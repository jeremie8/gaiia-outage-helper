import { expect, it } from 'vitest';
import { createGaiiaClient } from '../../src/gaiia/client.js';
import {
  extraIncidentPlans,
  seedExtraIncidents,
} from '../../../../scripts/seed/extra-incidents.js';

it('creates each plan, adds eligible existing accounts, and leaves incidents unchanged on rerun', async () => {
  const pageInfo = { hasNextPage: false, endCursor: null };
  const incidents: Record<string, { id: string; name: string; startedAt: string }> = {};
  const impacted: Record<string, string[]> = {};
  const accounts = Array.from({ length: 6 }, (_, i) => ({
    id: `a${i}`,
    readableId: i,
    displayName: i === 5 ? '[JV-POC] customer' : `customer ${i}`,
    communicationPreferences: { smsMessagingEnabled: false, emailMessagingEnabled: true },
    billingSettings: { billingPeriodDay: i === 0 ? 1 : null },
    billingSubscriptions: {
      nodes: [
        {
          status: 'ACTIVE',
          activatedAt: '2020-01-01T00:00:00Z',
          productVersion: {
            paymentStrategy: 'RECURRING',
            currency: 'USD',
            product: {
              name: 'Internet',
              type: 'DEBIT',
              productCategory: { type: 'INTERNET_PLAN' },
            },
          },
        },
      ],
      pageInfo,
    },
  }));
  const fetcher: typeof fetch = (_url, init) => {
    const { query, variables } = JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as {
      query: string;
      variables: {
        id: string;
        filters: { name: { equals: string } };
        input: { name: string; startedAt: string; incidentId: string; accountIds: string[] };
      };
    };
    let data: unknown;
    if (query.includes('query SeedCandidateAccounts'))
      data = { accounts: { nodes: accounts, pageInfo } };
    else if (query.includes('query ListIncidents'))
      data = {
        incidents: {
          nodes: Object.values(incidents).filter((i) => i.name === variables.filters.name.equals),
          pageInfo,
        },
      };
    else if (query.includes('mutation CreateIncident')) {
      const input = variables.input;
      const incident = { ...input, id: input.name };
      incidents[input.name] = incident;
      impacted[incident.id] = [];
      data = { createIncident: { incident, errors: [] } };
    } else if (query.includes('query IncidentWithImpactedAccounts'))
      data = {
        incident: {
          impactedAccounts: {
            nodes: impacted[variables.id]!.map((id) => ({ account: { id } })),
            pageInfo,
          },
        },
      };
    else if (query.includes('mutation AddImpactedAccounts')) {
      impacted[variables.input.incidentId]!.push(...variables.input.accountIds);
      data = {
        addImpactedAccountsToIncident: {
          numberOfNewlyAddedAccounts: variables.input.accountIds.length,
          errors: [],
        },
      };
    } else throw new Error('Unexpected operation');
    return Promise.resolve(new Response(JSON.stringify({ data }), { status: 200 }));
  };
  const client = createGaiiaClient({ apiKey: 'test', fetch: fetcher });
  const now = Date.parse('2026-12-13T12:00:00Z');
  const plans = extraIncidentPlans(now);
  expect(Date.parse(plans[0]!.resolvedAt!) - Date.parse(plans[0]!.startedAt)).toBe(
    5 * 60 * 60 * 1000,
  );
  const first = await seedExtraIncidents(client, now);
  expect(first.map((s) => [s.incident, s.addedAccounts])).toEqual(Array(3).fill(['created', 5]));
  expect(Object.values(incidents)).toMatchObject(plans);
  expect(Object.values(impacted)).toEqual(Array(3).fill(['a0', 'a1', 'a2', 'a3', 'a4']));
  const second = await seedExtraIncidents(client, now + 86400000);
  expect(second.map((s) => [s.incident, s.addedAccounts])).toEqual(Array(3).fill(['unchanged', 0]));
  expect(incidents[plans[2]!.name]!.startedAt).toBe('2026-12-11T12:00:00.000Z');
});
