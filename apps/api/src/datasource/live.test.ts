import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createGaiiaClient } from '../gaiia/client.js';
import { createLiveDataSource, MAX_CONCURRENT_REQUESTS } from './live.js';
import { DataSourceError } from './types.js';

const requestSchema = z.object({
  query: z.string(),
  variables: z.record(z.string(), z.unknown()),
});

type Variables = Record<string, unknown>;
type Handler = (variables: Variables) => unknown;

interface Call {
  operation: string;
  variables: Variables;
}

function fakeGaiia(handlers: Record<string, Handler>) {
  const calls: Call[] = [];
  const fetch: typeof globalThis.fetch = async (_url, init) => {
    const body = requestSchema.parse(JSON.parse(z.string().parse(init?.body)));
    const operation = /^(?:query|mutation) (\w+)/.exec(body.query)?.[1] ?? '';
    calls.push({ operation, variables: body.variables });
    const handler = handlers[operation];
    if (!handler) throw new Error(`unexpected operation ${operation}`);
    const result = await handler(body.variables);
    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' },
    });
  };
  const client = createGaiiaClient({ apiKey: 'test-key', endpoint: 'https://gaiia.test', fetch });
  const dataSource = createLiveDataSource({
    client,
    now: () => new Date('2026-12-13T12:00:00.000Z'),
  });
  return { dataSource, calls };
}

const page = (hasNextPage: boolean, endCursor: string | null) => ({ hasNextPage, endCursor });

function incident(id: string, accountIds: string[], pageInfo = page(false, null)) {
  return {
    data: {
      incident: {
        id,
        readableId: 1,
        name: `[JV-POC] ${id}`,
        status: 'ONGOING',
        severity: 'HIGH',
        startedAt: '2025-05-12T07:00:00.000Z',
        resolvedAt: null,
        estimatedResolvedAt: null,
        impactedAccounts: {
          nodes: accountIds.map((accountId) => ({
            id: `impacted_${accountId}`,
            addition: null,
            account: { id: accountId, readableId: 1, displayName: accountId },
          })),
          pageInfo,
        },
      },
    },
  };
}

function account(id: string, subscriptionIds: string[], pageInfo = page(false, null)) {
  return {
    data: {
      account: {
        id,
        readableId: 1,
        displayName: `[JV-POC] ${id}`,
        communicationPreferences: { smsMessagingEnabled: true, emailMessagingEnabled: true },
        primaryContact: {
          email: `${id}@example.com`,
          mobilePhone: null,
          communicationTypeSubscriptions: [],
        },
        billingSettings: {
          billingCycleEnabled: true,
          billingPeriodDay: 1,
          invoiceDay: 1,
          currency: 'USD',
        },
        billingSubscriptions: {
          nodes: subscriptionIds.map((subscriptionId) => ({
            id: subscriptionId,
            status: 'ACTIVE',
            quantity: 1,
            assignedAt: '2023-08-01T14:02:59+00:00',
            activatedAt: '2023-08-01T14:02:59+00:00',
            suspendedAt: null,
            unassignedAt: null,
            customPrice: null,
            discountedPrice: null,
            customPercent: null,
            productVersion: {
              id: 'product_version_super500',
              price: 5799,
              currency: 'USD',
              paymentStrategy: 'RECURRING',
              usageType: 'LICENSED',
              percentage: null,
              percentageApplicationType: null,
              product: {
                name: 'Super 500',
                type: 'DEBIT',
                numberOfRecurrences: null,
                productCategory: { name: 'Internet', type: 'INTERNET_PLAN' },
              },
            },
          })),
          pageInfo,
        },
      },
    },
  };
}

const notFound = {
  data: null,
  errors: [{ message: 'Incident not found', extensions: { code: 'INCIDENT_NOT_FOUND' } }],
};

const accountIds = Array.from({ length: 10 }, (_, i) => `account_${i}`);

describe('getIncidentContext', () => {
  it('paginates impacted accounts and subscriptions, with at most 4 account fetches at once', async () => {
    let inFlight = 0;
    let maxInFlight = 0;
    const { dataSource, calls } = fakeGaiia({
      IncidentWithImpactedAccounts: ({ after }) =>
        after === null
          ? incident('incident_a', accountIds.slice(0, 6), page(true, 'cursor-1'))
          : incident('incident_a', accountIds.slice(6)),
      AccountForCredit: async ({ id, after }) => {
        inFlight += 1;
        maxInFlight = Math.max(maxInFlight, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 5));
        inFlight -= 1;
        const accountId = String(id);
        if (accountId === 'account_0' && after === null) {
          return account(accountId, ['sub_0a'], page(true, 'sub-cursor'));
        }
        return account(accountId, [accountId === 'account_0' ? 'sub_0b' : `sub_${accountId}`]);
      },
    });

    const context = await dataSource.getIncidentContext('incident_a');

    expect(context.incident.impactedAccountIds).toEqual(accountIds);
    expect(context.accounts.map((a) => a.id)).toEqual(accountIds);
    expect(context.subscriptions.map((s) => s.id)).toEqual([
      'sub_0a',
      'sub_0b',
      ...accountIds.slice(1).map((id) => `sub_${id}`),
    ]);
    expect(context.subscriptions.every((s) => s.productVersion.priceCents === 5799)).toBe(true);
    expect(context.fetchedAt).toBe('2026-12-13T12:00:00.000Z');
    expect(maxInFlight).toBe(MAX_CONCURRENT_REQUESTS);

    const incidentCalls = calls.filter((c) => c.operation === 'IncidentWithImpactedAccounts');
    expect(incidentCalls.map((c) => c.variables.after)).toEqual([null, 'cursor-1']);
    expect(incidentCalls.every((c) => c.variables.first === 250)).toBe(true);
    const accountCalls = calls.filter((c) => c.operation === 'AccountForCredit');
    expect(accountCalls).toHaveLength(11);
    expect(accountCalls.every((c) => c.variables.first === 100)).toBe(true);
  });

  it('omits an account with an invalid subscription connection', async () => {
    const bad = account('bad', []);
    const { dataSource } = fakeGaiia({
      IncidentWithImpactedAccounts: () => incident('incident_a', ['bad', 'good']),
      AccountForCredit: ({ id }) =>
        id === 'bad'
          ? { data: { account: { ...bad.data.account, billingSubscriptions: null } } }
          : account(String(id), []),
    });
    const context = await dataSource.getIncidentContext('incident_a');
    expect(context.accounts.map((item) => item.id)).toEqual(['good']);
    expect(context.warnings).toHaveLength(1);
  });

  it('omits an account with a missing response field and warns', async () => {
    const { dataSource } = fakeGaiia({
      IncidentWithImpactedAccounts: () => incident('incident_a', ['bad', 'good']),
      AccountForCredit: ({ id }) => (id === 'bad' ? { data: {} } : account(String(id), [])),
    });
    const context = await dataSource.getIncidentContext('incident_a');
    expect(context.accounts.map((item) => item.id)).toEqual(['good']);
    expect(context.warnings).toMatchObject([{ code: 'IMPACTED_ACCOUNT_UNREADABLE' }]);
  });

  it('omits an account with a malformed payload and warns', async () => {
    const { dataSource } = fakeGaiia({
      IncidentWithImpactedAccounts: () => incident('incident_a', ['bad', 'good']),
      AccountForCredit: ({ id }) =>
        id === 'bad' ? { data: { account: 'invalid' } } : account(String(id), []),
    });
    const context = await dataSource.getIncidentContext('incident_a');
    expect(context.accounts.map((item) => item.id)).toEqual(['good']);
    expect(context.warnings).toMatchObject([{ code: 'IMPACTED_ACCOUNT_UNREADABLE' }]);
  });

  it('omits an account with a malformed subscription and warns', async () => {
    const bad = account('bad', ['sub_bad']);
    const node = bad.data.account.billingSubscriptions.nodes[0];
    if (!node) throw new Error('missing test subscription');
    const { dataSource } = fakeGaiia({
      IncidentWithImpactedAccounts: () => incident('incident_a', ['bad', 'good']),
      AccountForCredit: ({ id }) =>
        id === 'bad'
          ? {
              data: {
                account: {
                  ...bad.data.account,
                  billingSubscriptions: {
                    ...bad.data.account.billingSubscriptions,
                    nodes: [{ ...node, productVersion: null }],
                  },
                },
              },
            }
          : account(String(id), []),
    });
    const context = await dataSource.getIncidentContext('incident_a');
    expect(context.accounts.map((item) => item.id)).toEqual(['good']);
    expect(context.warnings).toMatchObject([{ code: 'IMPACTED_ACCOUNT_UNREADABLE' }]);
  });

  it('throws INCIDENT_NOT_FOUND for an unknown incident', async () => {
    const { dataSource } = fakeGaiia({ IncidentWithImpactedAccounts: () => notFound });
    const error = await dataSource.getIncidentContext('incident_nope').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DataSourceError);
    expect(error).toMatchObject({ code: 'INCIDENT_NOT_FOUND' });
  });

  it('returns readable accounts and a warning when one is missing', async () => {
    const { dataSource } = fakeGaiia({
      IncidentWithImpactedAccounts: () => incident('incident_a', ['account_gone', 'account_ok']),
      AccountForCredit: ({ id }) =>
        id === 'account_gone' ? { data: { account: null } } : account(String(id), []),
    });
    const context = await dataSource.getIncidentContext('incident_a');
    expect(context.accounts.map((a) => a.id)).toEqual(['account_ok']);
    expect(context.warnings).toEqual([
      {
        code: 'IMPACTED_ACCOUNT_UNREADABLE',
        message: "1 impacted account couldn't be read and was left out",
      },
    ]);
  });
});

describe('listIncidents', () => {
  it('lists incidents with distinct impacted account counts and skips invalid ones', async () => {
    const resolvedWithoutDate = incident('incident_c', []);
    resolvedWithoutDate.data.incident.status = 'RESOLVED';
    const { dataSource, calls } = fakeGaiia({
      ListIncidents: ({ after }) => ({
        data: {
          incidents: {
            nodes: (after === null
              ? [incident('incident_a', []).data.incident, incident('incident_b', []).data.incident]
              : [resolvedWithoutDate.data.incident]
            ).map((row) => ({
              ...row,
              impactedAccounts: { totalCount: row.id === 'incident_a' ? 1 : 0 },
            })),
            pageInfo: after === null ? page(true, 'c1') : page(false, null),
          },
        },
      }),
      IncidentWithImpactedAccounts: ({ id }) => {
        if (id === 'incident_a') return incident('incident_a', ['account_1', 'account_1']);
        if (id === 'incident_b') return incident('incident_b', []);
        return resolvedWithoutDate;
      },
    });

    const summaries = await dataSource.listIncidents();

    expect(summaries.map((s) => [s.id, s.impactedAccountCount, s.status])).toEqual([
      ['incident_a', 1, 'ONGOING'],
      ['incident_b', 0, 'ONGOING'],
    ]);
    expect(calls.filter((c) => c.operation === 'ListIncidents')).toHaveLength(2);
    await expect(dataSource.getIncidentContext('incident_c')).rejects.toMatchObject({
      code: 'INVALID_DATA',
    });
  });
});

describe('account notes', () => {
  it('lists notes across pages', async () => {
    const { dataSource } = fakeGaiia({
      AccountNotes: ({ id, after }) => ({
        data: {
          account: {
            id,
            notes: {
              nodes:
                after === null
                  ? [{ id: 'note_1', content: '<div>one</div>', createdAt: '2026-01-02T00:00:00Z' }]
                  : [
                      {
                        id: 'note_2',
                        content: '<div>two</div>',
                        createdAt: '2026-01-01T00:00:00Z',
                      },
                    ],
              pageInfo: after === null ? page(true, 'n1') : page(false, null),
            },
          },
        },
      }),
    });

    expect(await dataSource.listAccountNotes('account_1')).toEqual([
      { id: 'note_1', content: '<div>one</div>' },
      { id: 'note_2', content: '<div>two</div>' },
    ]);
  });

  it('throws ACCOUNT_NOT_FOUND when the account does not exist', async () => {
    const { dataSource } = fakeGaiia({ AccountNotes: () => ({ data: { account: null } }) });
    await expect(dataSource.listAccountNotes('account_nope')).rejects.toMatchObject({
      code: 'ACCOUNT_NOT_FOUND',
    });
  });

  it('creates an HTML note linked to the account', async () => {
    const { dataSource, calls } = fakeGaiia({
      CreateNote: () => ({
        data: {
          createNote: {
            note: { id: 'note_new', content: '<p>credit</p>', createdAt: '2026-12-13T12:00:00Z' },
          },
        },
      }),
    });

    expect(await dataSource.createAccountNote('account_1', '<p>credit</p>')).toEqual({
      id: 'note_new',
    });
    expect(calls[0]?.variables).toEqual({
      input: { linkedEntityId: 'account_1', linkedEntityType: 'ACCOUNT', content: '<p>credit</p>' },
    });
  });

  it('fails when createNote returns no note', async () => {
    const { dataSource } = fakeGaiia({
      CreateNote: () => ({ data: { createNote: { note: null } } }),
    });
    await expect(dataSource.createAccountNote('account_1', '<p>x</p>')).rejects.toThrow(
      'createNote returned no note',
    );
  });
});

describe('deleteAccountNote', () => {
  for (const code of ['NOTE_ALREADY_DELETED', 'NOTE_NOT_FOUND']) {
    it(`accepts ${code}`, async () => {
      const { dataSource } = fakeGaiia({
        DeleteNote: () => ({ data: { deleteNote: { note: null, errors: [{ code }] } } }),
      });
      await expect(dataSource.deleteAccountNote('account', 'note')).resolves.toBeUndefined();
    });
  }
  it('rejects other errors and missing notes', async () => {
    for (const errors of [[{ code: 'NOT_NOTE_CREATOR' }], []]) {
      const { dataSource } = fakeGaiia({
        DeleteNote: () => ({ data: { deleteNote: { note: null, errors } } }),
      });
      await expect(dataSource.deleteAccountNote('account', 'note')).rejects.toThrow();
    }
  });
});

it('rejects unreadable incident rows when strict enumeration is requested', async () => {
  const { dataSource } = fakeGaiia({
    ListIncidents: () => ({ data: { incidents: { nodes: [{}], pageInfo: page(false, null) } } }),
  });
  await expect(dataSource.listIncidents({ strict: true })).rejects.toThrow();
});
