import {
  DEFAULT_POLICY,
  creditResultSchema,
  type Account,
  type CreditPolicy,
  type IncidentContext,
  type Subscription,
} from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { computeCredits } from './compute.js';

const ms = (iso: string) => Date.parse(iso);

interface SubscriptionChanges extends Partial<Omit<Subscription, 'productVersion' | 'product'>> {
  productVersion?: Partial<Subscription['productVersion']>;
  product?: Partial<Subscription['product']>;
}

function subscription(changes: SubscriptionChanges = {}): Subscription {
  const { productVersion, product, ...rest } = changes;
  return {
    id: 'sub-1',
    accountId: 'acc-1',
    status: 'ACTIVE',
    quantity: 1,
    activatedAt: '2026-01-01T00:00:00Z',
    suspendedAt: null,
    unassignedAt: null,
    customPriceCents: null,
    discountedPriceCents: null,
    customPercent: null,
    ...rest,
    productVersion: {
      id: 'pv-1',
      priceCents: 5799,
      currency: 'USD',
      paymentStrategy: 'RECURRING',
      usageType: 'LICENSED',
      ...productVersion,
    },
    product: {
      name: 'Super 500',
      type: 'DEBIT',
      categoryName: 'Internet',
      categoryType: 'INTERNET_PLAN',
      ...product,
    },
  };
}

function account(changes: Partial<Account> = {}): Account {
  return {
    id: 'acc-1',
    readableId: 1,
    displayName: '[JV-POC] Test',
    billingPeriodDay: 1,
    billingCycleEnabled: true,
    communicationPreferences: { email: true, sms: false },
    primaryContact: { email: null, mobilePhone: null, communicationTypeSubscriptions: [] },
    ...changes,
  };
}

function context(
  startedAt: string,
  resolvedAt: string | null,
  subscriptions: Subscription[],
  accounts: Account[] = [account()],
): IncidentContext {
  return {
    incident: {
      id: 'inc-1',
      readableId: 1,
      name: '[JV-POC] Outage',
      status: resolvedAt === null ? 'ONGOING' : 'RESOLVED',
      severity: 'HIGH',
      startedAt,
      resolvedAt,
      estimatedResolvedAt: null,
      impactedAccountIds: accounts.map((a) => a.id),
    },
    accounts,
    subscriptions,
    fetchedAt: '2026-08-01T00:00:00Z',
  };
}

const NOW = ms('2026-08-01T00:00:00Z');
const JUNE_3_DAYS = ['2026-06-10T00:00:00Z', '2026-06-13T00:00:00Z'] as const;
const JULY_3_DAYS = ['2026-07-10T00:00:00Z', '2026-07-13T00:00:00Z'] as const;

function computeOne(
  window: readonly [string, string | null],
  changes: SubscriptionChanges = {},
  options: { account?: Partial<Account>; policy?: Partial<CreditPolicy>; now?: number } = {},
) {
  const result = computeCredits(
    context(window[0], window[1], [subscription(changes)], [account(options.account)]),
    { ...DEFAULT_POLICY, ...options.policy },
    options.now ?? NOW,
  );
  expect(creditResultSchema.safeParse(result).success).toBe(true);
  const line = result.accounts[0]?.lines[0];
  if (line === undefined) throw new Error('no line');
  return { result, line };
}

describe('SPEC worked examples (Super 500 at $57.99)', () => {
  it.each<[string, readonly [string, string], SubscriptionChanges, Partial<Account>, number]>([
    ['#1 2h outage', ['2026-06-10T08:00:00Z', '2026-06-10T10:00:00Z'], {}, {}, 0],
    ['#2 exactly 4h', ['2026-06-10T08:00:00Z', '2026-06-10T12:00:00Z'], {}, {}, 194],
    ['#3 3-day outage', JUNE_3_DAYS, {}, {}, 580],
    ['#4 3 days + 2h', ['2026-06-10T00:00:00Z', '2026-06-13T02:00:00Z'], {}, {}, 774],
    ['#5 3 days in a 31-day period', JULY_3_DAYS, {}, {}, 562],
    [
      '#6 longer than a billing period',
      ['2026-06-01T00:00:00Z', '2026-07-16T00:00:00Z'],
      {},
      {},
      5799,
    ],
    ['#7 activated mid-outage', JUNE_3_DAYS, { activatedAt: '2026-06-11T12:00:00Z' }, {}, 387],
    [
      '#8 suspended before the outage',
      JUNE_3_DAYS,
      { status: 'SUSPENDED', suspendedAt: '2026-05-20T00:00:00Z' },
      {},
      0,
    ],
    [
      '#9 suspended mid-outage',
      JUNE_3_DAYS,
      { status: 'SUSPENDED', suspendedAt: '2026-06-11T12:00:00Z' },
      {},
      387,
    ],
    ['#10 pending subscription', JUNE_3_DAYS, { status: 'PENDING', activatedAt: null }, {}, 0],
    [
      '#11 cancelled before the outage',
      JUNE_3_DAYS,
      { status: 'CANCELLED', unassignedAt: '2026-05-31T00:00:00Z' },
      {},
      0,
    ],
    [
      '#12 activated just before resolution',
      JUNE_3_DAYS,
      { activatedAt: '2026-06-12T21:00:00Z' },
      {},
      0,
    ],
    ['#13 account with no billing period', JULY_3_DAYS, {}, { billingPeriodDay: null }, 562],
  ])('%s', (_, window, changes, accountChanges, expectedCents) => {
    const { line, result } = computeOne(window, changes, { account: accountChanges });
    expect(line.creditCents).toBe(expectedCents);
    expect(result.totalsByCurrency).toEqual({ USD: expectedCents });
  });

  it.each<[string, readonly [string, string], SubscriptionChanges, string]>([
    ['#1', ['2026-06-10T08:00:00Z', '2026-06-10T10:00:00Z'], {}, 'underMinimum'],
    [
      '#8',
      JUNE_3_DAYS,
      { status: 'SUSPENDED', suspendedAt: '2026-05-20T00:00:00Z' },
      'notInService',
    ],
    ['#10', JUNE_3_DAYS, { status: 'PENDING', activatedAt: null }, 'statusExcluded'],
    [
      '#11',
      JUNE_3_DAYS,
      { status: 'CANCELLED', unassignedAt: '2026-05-31T00:00:00Z' },
      'notInService',
    ],
    ['#12', JUNE_3_DAYS, { activatedAt: '2026-06-12T21:00:00Z' }, 'underMinimum'],
  ])('%s is not credited and names the reason', (_, window, changes, reason) => {
    const { line } = computeOne(window, changes);
    expect(line).toMatchObject({ credited: false, reason, creditCents: 0 });
    expect(line.steps.at(-1)).toMatchObject({ kind: 'notCredited', reason });
  });

  it('#3 explains every step', () => {
    const { line, result } = computeOne(JUNE_3_DAYS);
    expect(line).toMatchObject({
      credited: true,
      reason: null,
      affectedHours: 72,
      creditedDays: 3,
      periodDays: 30,
      monthlyPriceCents: 5799,
      warnings: [],
    });
    expect(line.steps).toEqual([
      {
        kind: 'price',
        source: 'listPrice',
        unitPriceCents: 5799,
        quantity: 1,
        monthlyPriceCents: 5799,
      },
      {
        kind: 'outageWindow',
        startedAt: '2026-06-10T00:00:00.000Z',
        endedAt: '2026-06-13T00:00:00.000Z',
        hours: 72,
        provisional: false,
      },
      {
        kind: 'serviceOverlap',
        serviceStartAt: '2026-01-01T00:00:00.000Z',
        serviceEndAt: null,
        affectedHours: 72,
        wholeWindow: true,
      },
      { kind: 'rounding', affectedHours: 72, creditedDays: 3, roundedUp: false },
      {
        kind: 'billingPeriod',
        periodStart: '2026-06-01T00:00:00.000Z',
        periodEnd: '2026-07-01T00:00:00.000Z',
        periodDays: 30,
        source: 'billingPeriodDay',
      },
      {
        kind: 'proration',
        monthlyPriceCents: 5799,
        creditedDays: 3,
        periodDays: 30,
        rawCents: 579.9,
        roundedCents: 580,
      },
    ]);
    expect(result.computedForWindow).toEqual({
      startedAt: '2026-06-10T00:00:00.000Z',
      endedAt: '2026-06-13T00:00:00.000Z',
      provisional: false,
    });
  });

  it('#6 records the cap', () => {
    const { line } = computeOne(['2026-06-01T00:00:00Z', '2026-07-16T00:00:00Z']);
    expect(line.steps.at(-1)).toEqual({ kind: 'cap', uncappedCents: 8699, capCents: 5799 });
  });

  it('#7 shows the partial overlap', () => {
    const { line } = computeOne(JUNE_3_DAYS, { activatedAt: '2026-06-11T12:00:00Z' });
    expect(line.steps).toContainEqual({
      kind: 'serviceOverlap',
      serviceStartAt: '2026-06-11T12:00:00.000Z',
      serviceEndAt: null,
      affectedHours: 36,
      wholeWindow: false,
    });
  });

  it('#12 states the minimum', () => {
    const { line } = computeOne(JUNE_3_DAYS, { activatedAt: '2026-06-12T21:00:00Z' });
    expect(line.affectedHours).toBe(3);
    expect(line.steps.at(-1)).toEqual({
      kind: 'notCredited',
      reason: 'underMinimum',
      minimumHours: 4,
    });
  });

  it('#13 uses the calendar month', () => {
    const { line } = computeOne(JULY_3_DAYS, {}, { account: { billingPeriodDay: null } });
    expect(line.steps).toContainEqual(
      expect.objectContaining({ kind: 'billingPeriod', periodDays: 31, source: 'calendarMonth' }),
    );
  });
});

describe('SPEC account-level example (3-day outage, sandbox products)', () => {
  const lines = [
    subscription({
      id: 'mega',
      productVersion: { priceCents: 3699 },
      product: { name: 'Mega 250' },
    }),
    subscription({
      id: 'router',
      productVersion: { priceCents: 450 },
      product: { name: 'Router', categoryName: 'Equipment', categoryType: 'OTHER' },
    }),
    subscription({
      id: 'discount',
      productVersion: { priceCents: 1111 },
      product: { name: 'test', type: 'DISCOUNT' },
    }),
  ];

  it('credits only the main service', () => {
    const result = computeCredits(context(...JUNE_3_DAYS, lines), DEFAULT_POLICY, NOW);
    const credit = result.accounts[0];
    expect(
      credit?.lines.map((line) => [line.subscriptionId, line.creditCents, line.reason]),
    ).toEqual([
      ['mega', 370, null],
      ['router', 0, 'categoryNotCreditable'],
      ['discount', 0, 'productTypeNotCreditable'],
    ]);
    expect(credit?.lines[1]?.steps).toEqual([
      expect.objectContaining({ kind: 'price', monthlyPriceCents: 450 }),
      { kind: 'notCredited', reason: 'categoryNotCreditable', rejectedValue: 'OTHER' },
    ]);
    expect(credit?.totalsByCurrency).toEqual({ USD: 370 });
    expect(result.totalsByCurrency).toEqual({ USD: 370 });
  });

  it('credits the router at $0.45 when the ISP credits OTHER', () => {
    const policy = {
      ...DEFAULT_POLICY,
      creditableCategoryTypes: [...DEFAULT_POLICY.creditableCategoryTypes, 'OTHER' as const],
    };
    const result = computeCredits(context(...JUNE_3_DAYS, lines), policy, NOW);
    expect(result.accounts[0]?.lines[1]?.creditCents).toBe(45);
    expect(result.totalsByCurrency).toEqual({ USD: 415 });
  });
});

describe('boundaries', () => {
  it.each<[string, string, boolean, number]>([
    ['3h59m of affected time is under the minimum', '2026-06-12T20:01:00Z', false, 0],
    ['4h00m of affected time qualifies', '2026-06-12T20:00:00Z', true, 194],
  ])('%s (incident 72h, activated late)', (_, activatedAt, credited, cents) => {
    const { line } = computeOne(JUNE_3_DAYS, { activatedAt });
    expect(line).toMatchObject({ credited, creditCents: cents });
  });

  it.each<[string, string, number, number]>([
    ['24h00m is one day', '2026-06-11T00:00:00Z', 1, 194],
    ['24h01m rounds up to two days', '2026-06-11T00:01:00Z', 2, 387],
  ])('%s', (_, resolvedAt, days, cents) => {
    const { line } = computeOne(['2026-06-10T00:00:00Z', resolvedAt]);
    expect(line).toMatchObject({ creditedDays: days, creditCents: cents });
  });

  it('adds no cent when the raw amount is already whole', () => {
    const { line } = computeOne(JUNE_3_DAYS, { productVersion: { priceCents: 3000 } });
    expect(line.creditCents).toBe(300);
    expect(line.steps).toContainEqual(
      expect.objectContaining({ kind: 'proration', rawCents: 300, roundedCents: 300 }),
    );
  });

  it('keeps the period containing startedAt when the outage crosses into the next one', () => {
    const { line } = computeOne(['2026-06-28T00:00:00Z', '2026-07-03T00:00:00Z']);
    expect(line).toMatchObject({ creditedDays: 5, periodDays: 30, creditCents: 967 });
  });

  it('uses now as the end of an ongoing incident and marks the result provisional', () => {
    const now = ms('2026-06-10T05:00:00Z');
    const { line, result } = computeOne(['2026-06-10T00:00:00Z', null], {}, { now });
    expect(line).toMatchObject({ affectedHours: 5, creditedDays: 1, creditCents: 194 });
    expect(line.steps).toContainEqual(
      expect.objectContaining({ kind: 'outageWindow', provisional: true }),
    );
    expect(result.computedForWindow).toEqual({
      startedAt: '2026-06-10T00:00:00.000Z',
      endedAt: '2026-06-10T05:00:00.000Z',
      provisional: true,
    });
  });

  it('credits nothing for an ongoing incident with no elapsed time, whatever the minimum', () => {
    const { line } = computeOne(
      ['2026-06-10T00:00:00Z', null],
      {},
      { now: ms('2026-06-09T00:00:00Z'), policy: { minimumOutageHours: 0 } },
    );
    expect(line).toMatchObject({ credited: false, reason: 'notInService', affectedHours: 0 });
  });

  it('ignores customPercent and warns', () => {
    const { line } = computeOne(JUNE_3_DAYS, { customPercent: 50 });
    expect(line).toMatchObject({ creditCents: 580, warnings: ['customPercentIgnored'] });
  });

  it('warns about customPercent on a line that is not credited too', () => {
    const { line } = computeOne(JUNE_3_DAYS, { customPercent: 50, status: 'PENDING' });
    expect(line.warnings).toEqual(['customPercentIgnored']);
  });

  it('prorates the effective price times quantity', () => {
    const { line } = computeOne(JUNE_3_DAYS, { customPriceCents: 4000, quantity: 2 });
    expect(line).toMatchObject({ monthlyPriceCents: 8000, creditCents: 800 });
  });
});

describe('policy switches', () => {
  it('uses a fixed 30-day period for an account with no billing period when set', () => {
    const { line } = computeOne(
      JULY_3_DAYS,
      {},
      { account: { billingPeriodDay: null }, policy: { noBillingPeriodFallback: 'fixed30Days' } },
    );
    expect(line).toMatchObject({ periodDays: 30, creditCents: 580 });
  });

  it('prorates exact hours when rounding to whole days is off', () => {
    const { line } = computeOne(
      JUNE_3_DAYS,
      { activatedAt: '2026-06-11T12:00:00Z' },
      { policy: { roundUpToWholeDays: false } },
    );
    expect(line).toMatchObject({ creditedDays: 1.5, creditCents: 290 });
    expect(line.steps).toContainEqual({
      kind: 'rounding',
      affectedHours: 36,
      creditedDays: 1.5,
      roundedUp: false,
    });
  });

  it('does not cap when capping is off', () => {
    const { line } = computeOne(
      ['2026-06-01T00:00:00Z', '2026-07-16T00:00:00Z'],
      {},
      {
        policy: { capAtOneBillingPeriod: false },
      },
    );
    expect(line.creditCents).toBe(8699);
    expect(line.steps.some((step) => step.kind === 'cap')).toBe(false);
  });

  it('applies a different minimum', () => {
    const { line } = computeOne(
      ['2026-06-10T08:00:00Z', '2026-06-10T10:00:00Z'],
      {},
      { policy: { minimumOutageHours: 2 } },
    );
    expect(line.creditCents).toBe(194);
  });
  it('still finds a never-activated subscription out of service when PENDING is allowed', () => {
    const { line } = computeOne(
      JUNE_3_DAYS,
      { status: 'PENDING', activatedAt: null },
      { policy: { excludedStatuses: [] } },
    );
    expect(line).toMatchObject({ credited: false, reason: 'notInService' });
    expect(line.steps).toContainEqual(
      expect.objectContaining({ kind: 'serviceOverlap', serviceStartAt: null }),
    );
  });
});

describe('accounts and currencies', () => {
  const cad = account({ id: 'acc-cad', billingPeriodDay: null });
  const usd = account({ id: 'acc-usd' });

  it('totals each currency separately across accounts', () => {
    const result = computeCredits(
      context(
        ...JUNE_3_DAYS,
        [
          subscription({ id: 'u1', accountId: 'acc-usd' }),
          subscription({ id: 'u2', accountId: 'acc-usd', productVersion: { priceCents: 3699 } }),
          subscription({ id: 'c1', accountId: 'acc-cad', productVersion: { currency: 'CAD' } }),
        ],
        [usd, cad],
      ),
      DEFAULT_POLICY,
      NOW,
    );
    expect(result.accounts.map((a) => [a.accountId, a.totalsByCurrency])).toEqual([
      ['acc-usd', { USD: 950 }],
      ['acc-cad', { CAD: 580 }],
    ]);
    expect(result.totalsByCurrency).toEqual({ USD: 950, CAD: 580 });
  });

  it('does not credit an UNKNOWN currency line and keeps it out of the totals', () => {
    const result = computeCredits(
      context(...JUNE_3_DAYS, [
        subscription({ id: 'known' }),
        subscription({ id: 'unknown', productVersion: { currency: 'UNKNOWN' } }),
      ]),
      DEFAULT_POLICY,
      NOW,
    );
    expect(result.accounts[0]?.lines[1]).toMatchObject({
      credited: false,
      reason: 'unknownCurrency',
      creditCents: 0,
    });
    expect(result.accounts[0]?.totalsByCurrency).toEqual({ USD: 580 });
    expect(result.totalsByCurrency).toEqual({ USD: 580 });
    expect(result.totalsByCurrency).not.toHaveProperty('UNKNOWN');
  });

  it('keeps an account with no subscriptions, with empty totals', () => {
    const result = computeCredits(context(...JUNE_3_DAYS, [], [usd]), DEFAULT_POLICY, NOW);
    expect(result.accounts).toEqual([{ accountId: 'acc-usd', lines: [], totalsByCurrency: {} }]);
    expect(result.totalsByCurrency).toEqual({});
  });

  it('rejects a subscription whose account is missing from the context', () => {
    expect(() =>
      computeCredits(
        context(...JUNE_3_DAYS, [subscription({ accountId: 'ghost' })]),
        DEFAULT_POLICY,
        NOW,
      ),
    ).toThrow(/ghost/);
  });

  it('returns the incident id and the policy used', () => {
    const policy = { ...DEFAULT_POLICY, minimumOutageHours: 1 };
    const result = computeCredits(context(...JUNE_3_DAYS, []), policy, NOW);
    expect(result).toMatchObject({ incidentId: 'inc-1', policy });
  });
});

it.each(['CANCELLED', 'SUSPENDED'] as const)('warns when %s has no end date', (status) => {
  const ctx = context('2026-06-10T00:00:00Z', '2026-06-13T00:00:00Z', [subscription({ status })]);
  const line = computeCredits(ctx, DEFAULT_POLICY, ms('2026-08-01T00:00:00Z')).accounts[0]!
    .lines[0]!;
  expect(line.warnings).toContain('missingEndDate');
  expect(line.affectedHours).toBe(72);
});

it('does not warn for active subscriptions', () => {
  const ctx = context('2026-06-10T00:00:00Z', '2026-06-13T00:00:00Z', [subscription()]);
  expect(
    computeCredits(ctx, DEFAULT_POLICY, ms('2026-08-01T00:00:00Z')).accounts[0]!.lines[0]!.warnings,
  ).not.toContain('missingEndDate');
});
