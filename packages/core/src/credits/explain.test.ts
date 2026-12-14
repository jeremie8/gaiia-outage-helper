import {
  DEFAULT_POLICY,
  type Account,
  type CreditLine,
  type CreditPolicy,
  type Subscription,
} from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { computeCredits } from './compute.js';
import { explainLine } from './explain.js';

interface Changes extends Partial<Omit<Subscription, 'productVersion' | 'product'>> {
  productVersion?: Partial<Subscription['productVersion']>;
  product?: Partial<Subscription['product']>;
}

const JUNE_3_DAYS = ['2026-06-10T00:00:00Z', '2026-06-13T00:00:00Z'] as const;

function lineFor(
  window: readonly [string, string | null],
  changes: Changes = {},
  options: { account?: Partial<Account>; policy?: Partial<CreditPolicy>; now?: string } = {},
): CreditLine {
  const { productVersion, product, ...rest } = changes;
  const account: Account = {
    id: 'acc-1',
    readableId: 1,
    displayName: '[JV-POC] Test',
    billingPeriodDay: 1,
    billingCycleEnabled: true,
    communicationPreferences: { email: true, sms: false },
    primaryContact: { email: null, mobilePhone: null, communicationTypeSubscriptions: [] },
    ...options.account,
  };
  const subscription: Subscription = {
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
  const result = computeCredits(
    {
      incident: {
        id: 'inc-1',
        readableId: 1,
        name: '[JV-POC] Outage',
        status: window[1] === null ? 'ONGOING' : 'RESOLVED',
        severity: 'HIGH',
        startedAt: window[0],
        resolvedAt: window[1],
        estimatedResolvedAt: null,
        impactedAccountIds: ['acc-1'],
      },
      accounts: [account],
      subscriptions: [subscription],
      fetchedAt: '2026-08-01T00:00:00Z',
    },
    { ...DEFAULT_POLICY, ...options.policy },
    Date.parse(options.now ?? '2026-08-01T00:00:00Z'),
  );
  const line = result.accounts[0]?.lines[0];
  if (line === undefined) throw new Error('no line');
  return line;
}

describe('explainLine', () => {
  it('explains the SPEC 3-day example', () => {
    expect(explainLine(lineFor(JUNE_3_DAYS))).toBe(
      'Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service the whole time. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 3 ÷ 30 = $5.80.',
    );
  });

  it('names the equipment rule for the Router line', () => {
    const line = lineFor(JUNE_3_DAYS, {
      productVersion: { priceCents: 450 },
      product: { name: 'Router', categoryType: 'OTHER' },
    });
    expect(explainLine(line)).toBe(
      'Router — not credited: equipment (category OTHER) is excluded by policy.',
    );
  });

  it.each<[string, Changes, string]>([
    [
      'payment strategy',
      { productVersion: { paymentStrategy: 'ONE_TIME' } },
      'payment strategy ONE_TIME is excluded by policy',
    ],
    [
      'product type',
      { product: { type: 'DISCOUNT' } },
      'product type DISCOUNT is excluded by policy',
    ],
    [
      'other category',
      { product: { categoryType: 'TV_PLAN' } },
      'category TV_PLAN is excluded by policy',
    ],
    ['status', { status: 'PENDING', activatedAt: null }, 'status PENDING is excluded by policy'],
    ['unknown status', { status: 'UNKNOWN' }, 'the subscription status is unknown'],
    ['unknown currency', { productVersion: { currency: 'UNKNOWN' } }, 'the currency is unknown'],
  ])('names the %s rule', (_, changes, reason) => {
    const line = lineFor(JUNE_3_DAYS, changes, {
      policy: { creditableCategoryTypes: ['INTERNET_PLAN'] },
    });
    expect(explainLine(line)).toBe(`Super 500 — not credited: ${reason}.`);
  });

  it('explains a line under the minimum', () => {
    const line = lineFor(JUNE_3_DAYS, { activatedAt: '2026-06-12T21:00:00Z' });
    expect(explainLine(line)).toBe(
      'Super 500 — not credited: affected for 3h, under the 4h minimum.',
    );
  });

  it('keeps sub-minute precision without rounding up to the minimum', () => {
    const line = lineFor(JUNE_3_DAYS, { activatedAt: '2026-06-12T20:00:30Z' });
    expect(explainLine(line)).toBe(
      'Super 500 — not credited: affected for 3h59m30s, under the 4h minimum.',
    );
  });

  it('explains a line not in service', () => {
    const line = lineFor(JUNE_3_DAYS, { unassignedAt: '2026-05-31T00:00:00Z' });
    expect(explainLine(line)).toBe('Super 500 — not credited: not in service during the outage.');
  });

  it('explains a capped line', () => {
    const line = lineFor(['2026-06-01T00:00:00Z', '2026-07-16T00:00:00Z']);
    expect(explainLine(line)).toBe(
      'Super 500 — $57.99/month. Outage 1080h (Jun 1 00:00 → Jul 16 00:00 UTC), in service the whole time. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 45 ÷ 30 = $86.99, capped at one month: $57.99.',
    );
  });

  it('says the end of a provisional window is now', () => {
    const line = lineFor([JUNE_3_DAYS[0], null], {}, { now: '2026-06-11T06:30:00Z' });
    expect(explainLine(line)).toBe(
      'Super 500 — $57.99/month. Outage ongoing, 30h30m so far (Jun 10 00:00 → now, Jun 11 06:30 UTC), in service the whole time. 30h30m rounds up to 2 days. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 2 ÷ 30 = $3.87.',
    );
  });

  it('includes the customPercent warning', () => {
    const line = lineFor(JUNE_3_DAYS, { customPercent: 50 });
    expect(explainLine(line)).toBe(
      'Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service the whole time. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 3 ÷ 30 = $5.80. Custom percent discount ignored: credits use the undiscounted price.',
    );
  });

  it('omits the customPercent warning on a not-credited line', () => {
    const line = lineFor(JUNE_3_DAYS, {
      customPercent: 50,
      product: { name: 'Router', categoryType: 'OTHER' },
    });
    expect(explainLine(line)).toBe(
      'Router — not credited: equipment (category OTHER) is excluded by policy.',
    );
  });

  it.each<[string, Changes, string]>([
    ['activated mid-outage', { activatedAt: '2026-06-11T12:00:00Z' }, '36h (from Jun 11 12:00)'],
    [
      'suspended mid-outage',
      { status: 'SUSPENDED', suspendedAt: '2026-06-11T12:00:00Z' },
      '36h (until Jun 11 12:00)',
    ],
  ])('bounds partial service when %s', (_, changes, service) => {
    expect(explainLine(lineFor(JUNE_3_DAYS, changes))).toBe(
      `Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service for ${service}. 36h rounds up to 2 days. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 2 ÷ 30 = $3.87.`,
    );
  });

  it('shows seconds so a few extra seconds explain the extra day', () => {
    const line = lineFor(['2026-06-10T00:00:00Z', '2026-06-13T00:00:30Z']);
    expect(explainLine(line)).toContain('Outage 72h00m30s (Jun 10 00:00 → Jun 13 00:00 UTC)');
    expect(explainLine(line)).toContain('72h00m30s rounds up to 4 days.');
  });

  it('shows partial service, price source, quantity and the billing-period fallback', () => {
    const line = lineFor(
      ['2026-07-10T00:00:00Z', '2026-07-13T00:00:00Z'],
      {
        quantity: 2,
        customPriceCents: 60000,
        activatedAt: '2026-07-11T12:00:00Z',
        status: 'SUSPENDED',
        suspendedAt: '2026-07-12T12:00:00Z',
        productVersion: { currency: 'CAD' },
      },
      { account: { billingPeriodDay: null } },
    );
    expect(explainLine(line)).toBe(
      'Super 500 — 2 × CA$600.00 = CA$1,200.00/month (custom price). Outage 72h (Jul 10 00:00 → Jul 13 00:00 UTC), in service for 24h (from Jul 11 12:00 until Jul 12 12:00). Billing period Jul 1 → Jul 31 (calendar month, no billing day set) = 31 days. CA$1,200.00 × 1 ÷ 31 = CA$38.71.',
    );
  });

  it('shows unrounded days and the fixed 30-day fallback', () => {
    const line = lineFor(
      ['2026-06-10T00:00:00Z', '2026-06-11T06:00:00Z'],
      { discountedPriceCents: 3000 },
      {
        account: { billingPeriodDay: null },
        policy: { roundUpToWholeDays: false, noBillingPeriodFallback: 'fixed30Days' },
      },
    );
    expect(explainLine(line)).toBe(
      'Super 500 — $30.00/month (discounted price). Outage 30h (Jun 10 00:00 → Jun 11 06:00 UTC), in service the whole time. Billing period Jun 10 → Jul 9 (fixed 30 days, no billing day set) = 30 days. $30.00 × 30h ÷ 720h = $1.25.',
    );
  });

  it('does not report rounding for fractional hours when rounding is off', () => {
    const line = lineFor(
      ['2026-06-10T00:00:00Z', '2026-06-10T00:23:00Z'],
      {},
      {
        policy: { minimumOutageHours: 0, roundUpToWholeDays: false },
      },
    );
    expect(explainLine(line)).not.toContain('rounds up');
    expect(line.steps).toContainEqual(
      expect.objectContaining({ kind: 'rounding', roundedUp: false }),
    );
  });

  it('marks a not-credited line on an ongoing outage', () => {
    const line = lineFor(
      [JUNE_3_DAYS[0], null],
      { activatedAt: '2026-06-11T04:00:00Z' },
      { now: '2026-06-11T06:00:00Z' },
    );
    expect(explainLine(line)).toBe(
      'Super 500 — not credited: affected for 2h, under the 4h minimum (outage ongoing).',
    );
  });

  it.each<[string, Changes]>([
    ['rejectedValue', { product: { categoryType: 'OTHER' } }],
    ['minimumHours', { activatedAt: '2026-06-12T21:00:00Z' }],
  ])('rejects a notCredited step missing %s', (_, changes) => {
    const line = lineFor(JUNE_3_DAYS, changes);
    const steps = line.steps.map((step) =>
      step.kind === 'notCredited' ? { kind: step.kind, reason: step.reason } : step,
    );
    expect(explainLine({ ...line, steps })).toBe('Credit details unavailable for Super 500.');
  });

  it('rejects a credited line missing a step', () => {
    const line = lineFor(JUNE_3_DAYS);
    expect(explainLine({ ...line, steps: line.steps.slice(1) })).toBe(
      'Credit details unavailable for Super 500.',
    );
  });
});
