import {
  DEFAULT_POLICY,
  type Account,
  type CreditLine,
  type CreditResult,
  type IncidentContext,
} from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { draftNotices, renderNotice, DEFAULT_NOTICE_TEMPLATES } from './index.js';

const account: Account = {
  id: 'a',
  readableId: 1,
  displayName: 'Alice',
  billingPeriodDay: 1,
  billingCycleEnabled: true,
  communicationPreferences: { email: true, sms: true },
  primaryContact: {
    email: 'a@example.com',
    mobilePhone: '123',
    communicationTypeSubscriptions: [],
  },
};
const context: IncidentContext = {
  incident: {
    id: 'i',
    readableId: 1,
    name: 'Cut',
    status: 'RESOLVED',
    severity: 'HIGH',
    startedAt: '2026-06-10T00:00:00Z',
    resolvedAt: '2026-06-13T00:00:00Z',
    estimatedResolvedAt: null,
    impactedAccountIds: ['a'],
  },
  accounts: [account],
  subscriptions: [],
  fetchedAt: '2026-06-14T00:00:00Z',
};
const line: CreditLine = {
  subscriptionId: 's',
  accountId: 'a',
  productName: 'Internet',
  currency: 'USD',
  monthlyPriceCents: 1000,
  affectedHours: 72,
  creditedDays: 3,
  periodDays: 30,
  creditCents: 100,
  credited: true,
  reason: null,
  steps: [],
  warnings: [],
};
const result: CreditResult = {
  incidentId: 'i',
  policy: DEFAULT_POLICY,
  accounts: [{ accountId: 'a', lines: [line], totalsByCurrency: { USD: 100 } }],
  totalsByCurrency: { USD: 100 },
  computedForWindow: {
    startedAt: '2026-06-10T00:00:00Z',
    endedAt: '2026-06-13T00:00:00Z',
    provisional: false,
  },
};
const draft = (a: Account = account, r: CreditResult = result) =>
  draftNotices({ ...context, accounts: [a] }, r)[0];

describe('draftNotices', () => {
  it('prefers email and includes the credit and window', () => {
    const notice = draft();
    expect(notice).toMatchObject({
      channel: 'email',
      subject: 'Service credit for the Jun 10, 2026 outage',
    });
    expect(notice?.body).toContain(
      'Hello Alice,\n\nYour service was interrupted from Jun 10, 2026 at 00:00 to Jun 13, 2026 at 00:00 UTC. We are providing a $1.00 USD credit. It will appear on your next invoice.\n\nThank you,\nYour service team',
    );
  });
  it('uses SMS when email is unavailable and truncates a long name', () => {
    const notice = draft({
      ...account,
      displayName: '😀'.repeat(150),
      primaryContact: { ...account.primaryContact, email: null },
    });
    expect(notice?.channel).toBe('sms');
    expect(notice?.body.length).toBeLessThanOrEqual(160);
    expect(notice?.body).toContain('$1.00 USD credit');
    expect(notice?.body).toContain('applied to your next invoice');
  });
  it('skips opted out accounts and accounts without an enabled contact point', () => {
    expect(
      draft({ ...account, communicationPreferences: { email: false, sms: false } }),
    ).toMatchObject({ channel: 'skipped', skipReason: 'opted-out' });
    expect(
      draft({
        ...account,
        primaryContact: { ...account.primaryContact, email: null, mobilePhone: ' ' },
      }),
    ).toMatchObject({ channel: 'skipped', skipReason: 'no-contact-point' });
    expect(
      draft({
        ...account,
        communicationPreferences: { email: false, sms: true },
        primaryContact: { ...account.primaryContact, mobilePhone: null },
      }),
    ).toMatchObject({ channel: 'skipped', skipReason: 'no-contact-point' });
  });
  it('requires a contact subscription only when configured', () => {
    const required = {
      ...result,
      policy: { ...DEFAULT_POLICY, noticeRequiredContactSubscription: 'account-updates' },
    };
    expect(draft(account, required)).toMatchObject({ channel: 'skipped', skipReason: 'opted-out' });
    expect(
      draft(
        {
          ...account,
          primaryContact: {
            ...account.primaryContact,
            communicationTypeSubscriptions: ['account-updates'],
          },
        },
        required,
      )?.channel,
    ).toBe('email');
    expect(draft()?.channel).toBe('email');
  });
  it('uses deltas and omits zero payable accounts', () => {
    const withDelta = (deltaCents: number): CreditResult => ({
      ...result,
      accounts: [{ ...result.accounts[0]!, lines: [{ ...line, deltaCents }] }],
    });
    expect(draft(account, withDelta(25))?.body).toContain('$0.25 USD');
    expect(draftNotices(context, withDelta(0))).toEqual([]);
    expect(
      draftNotices(context, {
        ...result,
        accounts: [{ ...result.accounts[0]!, lines: [{ ...line, creditCents: 0 }] }],
      }),
    ).toEqual([]);
  });
  it('falls back to a generic SMS when credit details do not fit', () => {
    const currencies = ['USD', 'CAD', 'EUR', 'GBP', 'ARS', 'COP', 'BMD'] as const;
    const lines = currencies.map((currency) => ({ ...line, currency, creditCents: 123456789 }));
    const notice = draft(
      { ...account, primaryContact: { ...account.primaryContact, email: null } },
      { ...result, accounts: [{ ...result.accounts[0]!, lines }] },
    );
    expect(notice).toEqual({
      accountId: 'a',
      channel: 'sms',
      body: 'Service credit for outage Jun 10, 2026 at 00:00 to Jun 13, 2026 at 00:00 UTC. See your next invoice for the amount.',
    });
    expect(notice!.body.length).toBeLessThanOrEqual(160);
  });
  it('skips a missing payable account', () => {
    expect(draftNotices({ ...context, accounts: [] }, result)).toEqual([
      { accountId: 'a', channel: 'skipped', skipReason: 'no-contact-point', body: '' },
    ]);
  });
  it('continues drafting when an account has malformed contact data', () => {
    const malformed = { ...account, id: 'bad', primaryContact: null } as unknown as Account;
    const policy = { ...DEFAULT_POLICY, noticeRequiredContactSubscription: 'updates' };
    const valid = {
      ...account,
      primaryContact: { ...account.primaryContact, communicationTypeSubscriptions: ['updates'] },
    };
    const notices = draftNotices(
      { ...context, accounts: [malformed, valid] },
      {
        ...result,
        policy,
        accounts: [{ ...result.accounts[0]!, accountId: 'bad' }, result.accounts[0]!],
      },
    );
    expect(notices.map(({ channel }) => channel)).toEqual(['skipped', 'email']);
  });
  it('drafts an SMS when the account name is missing', () => {
    const malformed = {
      ...account,
      displayName: null,
      primaryContact: { ...account.primaryContact, email: null },
    } as unknown as Account;
    expect(draft(malformed)?.channel).toBe('sms');
  });
});

it('renders known placeholders and preserves unknown ones', () => {
  expect(
    renderNotice('{customerName} {amount} {unknown}', { customerName: 'Alice', amount: '$1' }),
  ).toBe('Alice $1 {unknown}');
  const templates = {
    ...DEFAULT_NOTICE_TEMPLATES,
    email: {
      subject: '{incidentName} {outageStart}',
      body: '{customerName}|{amount}|{outageStart}|{outageEnd}|{outageDuration}|{incidentName}|{unknown}',
    },
  };
  expect(draftNotices(context, result, templates)[0]).toMatchObject({
    subject: 'Cut Jun 10, 2026 at 00:00',
    body: 'Alice|$1.00 USD|Jun 10, 2026 at 00:00|Jun 13, 2026 at 00:00|72h|Cut|{unknown}',
  });
});
it('shortens names before falling back for custom SMS templates', () => {
  const smsAccount = {
    ...account,
    displayName: 'A'.repeat(200),
    primaryContact: { ...account.primaryContact, email: null },
  };
  const templates = { ...DEFAULT_NOTICE_TEMPLATES, sms: { body: '{customerName}!' } };
  expect(draftNotices({ ...context, accounts: [smsAccount] }, result, templates)[0]?.body).toBe(
    'A'.repeat(159) + '!',
  );
  expect(
    draftNotices({ ...context, accounts: [smsAccount] }, result, {
      ...templates,
      sms: { body: 'x'.repeat(161) },
    })[0]?.body,
  ).toContain('See your next invoice');
});
