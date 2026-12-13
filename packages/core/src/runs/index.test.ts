import {
  DEFAULT_POLICY,
  type CreditLine,
  type CreditResult,
  type CreditRun,
  type Incident,
} from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { applyPriorRuns, computeCredits, detectIncidentChanges } from '../index.js';

const line: CreditLine = {
  subscriptionId: 'sub',
  accountId: 'acc',
  productName: 'Internet',
  currency: 'USD',
  monthlyPriceCents: 3000,
  affectedHours: 72,
  creditedDays: 3,
  periodDays: 30,
  creditCents: 300,
  credited: true,
  reason: null,
  steps: [],
  warnings: [],
};
const incident: Incident = {
  id: 'inc',
  readableId: 1,
  name: 'Outage',
  status: 'RESOLVED',
  severity: 'HIGH',
  startedAt: '2026-06-01T00:00:00Z',
  resolvedAt: '2026-06-04T00:00:00Z',
  estimatedResolvedAt: null,
  impactedAccountIds: ['acc'],
};
const result: CreditResult = {
  incidentId: 'inc',
  policy: DEFAULT_POLICY,
  accounts: [{ accountId: 'acc', lines: [line], totalsByCurrency: { USD: 300 } }],
  totalsByCurrency: { USD: 300 },
  computedForWindow: {
    startedAt: incident.startedAt,
    endedAt: incident.resolvedAt!,
    provisional: false,
  },
};
const run: CreditRun = {
  id: 'run',
  incidentId: 'inc',
  runNumber: 1,
  approvedAt: '2026-06-05T00:00:00Z',
  incidentSnapshot: {
    name: incident.name,
    startedAt: incident.startedAt,
    resolvedAt: incident.resolvedAt!,
    impactedAccountIds: ['acc'],
  },
  policy: DEFAULT_POLICY,
  lines: [
    { accountId: 'acc', subscriptionId: 'sub', creditCents: 300, currency: 'USD', explanation: '' },
  ],
  excludedAccountIds: [],
  totals: { USD: 300 },
};
function withCredit(cents: number): CreditResult {
  return {
    ...result,
    accounts: [{ ...result.accounts[0]!, lines: [{ ...line, creditCents: cents }] }],
  };
}

describe('applyPriorRuns', () => {
  it('leaves the result unchanged without runs', () => {
    expect(applyPriorRuns(result, [])).toBe(result);
  });
  it('credits only the extra day and reports delta totals', () => {
    const updated = applyPriorRuns(withCredit(400), [run]);
    expect(updated.accounts[0]!.lines[0]).toMatchObject({
      previouslyCreditedCents: 300,
      deltaCents: 100,
    });
    expect(updated.accounts[0]!.totalsByCurrency).toEqual({ USD: 100 });
    expect(updated.totalsByCurrency).toEqual({ USD: 100 });
  });
  it('retains over-credit when the incident is shortened', () => {
    const updated = applyPriorRuns(withCredit(200), [run]);
    expect(updated.accounts[0]!.lines[0]).toMatchObject({
      creditCents: 200,
      previouslyCreditedCents: 300,
      deltaCents: 0,
    });
    expect(updated.totalsByCurrency).toEqual({ USD: 0 });
  });
  it('credits new and previously excluded accounts in full', () => {
    const added = {
      ...line,
      accountId: 'new',
      subscriptionId: 'new-sub',
      currency: 'CAD' as const,
      creditCents: 250,
    };
    const input = {
      ...result,
      accounts: [
        ...result.accounts,
        { accountId: 'new', lines: [added], totalsByCurrency: { CAD: 250 } },
      ],
    };
    const updated = applyPriorRuns(input, [{ ...run, excludedAccountIds: ['acc'] }]);
    expect(updated.accounts.map((a) => a.lines[0]!.deltaCents)).toEqual([300, 250]);
    expect(updated.totalsByCurrency).toEqual({ USD: 300, CAD: 250 });
  });
  it('sums the deltas from successive runs without mutating the input', () => {
    const second = {
      ...run,
      id: 'run2',
      runNumber: 2,
      lines: [{ ...run.lines[0]!, creditCents: 100 }],
    };
    const updated = applyPriorRuns(withCredit(500), [run, second]);
    expect(updated.accounts[0]!.lines[0]).toMatchObject({
      previouslyCreditedCents: 400,
      deltaCents: 100,
    });
    expect(line.deltaCents).toBeUndefined();
  });
  it('does not subtract credits in a different currency', () => {
    const input = {
      ...result,
      accounts: [{ ...result.accounts[0]!, lines: [{ ...line, currency: 'CAD' as const }] }],
    };
    const updated = applyPriorRuns(input, [run]);
    expect(updated.accounts[0]!.lines[0]).toMatchObject({
      previouslyCreditedCents: 0,
      deltaCents: 300,
    });
    expect(updated.totalsByCurrency).toEqual({ CAD: 300 });
  });
  it('handles empty accounts and unknown currencies', () => {
    const input = {
      ...result,
      accounts: [
        { accountId: 'empty', lines: [], totalsByCurrency: {} },
        {
          accountId: 'acc',
          lines: [
            {
              ...line,
              currency: 'UNKNOWN' as const,
              creditCents: 0,
              credited: false,
              reason: 'unknownCurrency' as const,
            },
          ],
          totalsByCurrency: {},
        },
      ],
    };
    const updated = applyPriorRuns(input, [run]);
    expect(updated.totalsByCurrency).toEqual({});
    expect(updated.accounts[1]!.lines[0]).toMatchObject({
      previouslyCreditedCents: 0,
      deltaCents: 0,
    });
  });
});

describe('detectIncidentChanges', () => {
  it('returns no changes without a run or when only order changes', () => {
    expect(detectIncidentChanges(incident, undefined)).toEqual([]);
    expect(detectIncidentChanges(incident, run)).toEqual([]);
    expect(
      detectIncidentChanges(
        {
          ...incident,
          startedAt: '2026-06-01T00:00:00.000Z',
          resolvedAt: '2026-06-04T01:00:00+01:00',
        },
        run,
      ),
    ).toEqual([]);
  });
  it('reports window and account changes with old and new values', () => {
    expect(
      detectIncidentChanges(
        {
          ...incident,
          startedAt: '2026-06-02T00:00:00Z',
          resolvedAt: null,
          impactedAccountIds: ['new'],
        },
        run,
      ),
    ).toEqual([
      { kind: 'startedAt', oldValue: incident.startedAt, newValue: '2026-06-02T00:00:00Z' },
      { kind: 'resolvedAt', oldValue: incident.resolvedAt, newValue: null },
      { kind: 'accountAdded', oldValue: null, newValue: 'new' },
      { kind: 'accountRemoved', oldValue: 'acc', newValue: null },
    ]);
  });
});

it('recalculates actual incident windows across three runs and a shortening', () => {
  const context = {
    incident,
    accounts: [
      {
        id: 'acc',
        readableId: 1,
        displayName: 'Account',
        billingPeriodDay: 1,
        billingCycleEnabled: true,
        communicationPreferences: { email: true, sms: false },
        primaryContact: { email: null, mobilePhone: null, communicationTypeSubscriptions: [] },
      },
    ],
    subscriptions: [
      {
        id: 'sub',
        accountId: 'acc',
        status: 'ACTIVE' as const,
        quantity: 1,
        activatedAt: '2026-01-01T00:00:00Z',
        suspendedAt: null,
        unassignedAt: null,
        customPriceCents: null,
        discountedPriceCents: null,
        customPercent: null,
        productVersion: {
          id: 'pv',
          priceCents: 3000,
          currency: 'USD' as const,
          paymentStrategy: 'RECURRING' as const,
          usageType: 'LICENSED' as const,
        },
        product: {
          name: 'Internet',
          type: 'DEBIT' as const,
          categoryName: 'Internet',
          categoryType: 'INTERNET_PLAN' as const,
        },
      },
    ],
    fetchedAt: '2026-06-10T00:00:00Z',
  };
  const calculate = (resolvedAt: string) =>
    computeCredits(
      { ...context, incident: { ...incident, resolvedAt } },
      DEFAULT_POLICY,
      Date.parse(context.fetchedAt),
    );
  const first = calculate('2026-06-04T00:00:00Z');
  expect(first.accounts[0]!.lines[0]!.creditCents).toBe(300);
  const second = applyPriorRuns(calculate('2026-06-05T00:00:00Z'), [run]);
  expect(second.accounts[0]!.lines[0]!.deltaCents).toBe(100);
  const run2 = {
    ...run,
    id: 'run2',
    runNumber: 2,
    lines: [{ ...run.lines[0]!, creditCents: second.accounts[0]!.lines[0]!.deltaCents! }],
  };
  const third = applyPriorRuns(calculate('2026-06-06T00:00:00Z'), [run, run2]);
  expect(third.accounts[0]!.lines[0]).toMatchObject({
    previouslyCreditedCents: 400,
    deltaCents: 100,
  });
  const shortened = applyPriorRuns(calculate('2026-06-03T00:00:00Z'), [run, run2]);
  expect(shortened.accounts[0]!.lines[0]).toMatchObject({
    creditCents: 200,
    previouslyCreditedCents: 400,
    deltaCents: 0,
  });
});
