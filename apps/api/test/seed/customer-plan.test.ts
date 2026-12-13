import { describe, expect, it } from 'vitest';
import {
  CUSTOMER_SEEDS,
  chooseProductVersions,
  missingLines,
  needsBillingCycle,
  planAccount,
  PROBE_SEED,
  probeResult,
  type ProductVersionNode,
} from '../../../../scripts/seed/customer-plan.js';

function version(
  id: string,
  overrides: Partial<Omit<ProductVersionNode, 'product'>> & {
    product?: Partial<ProductVersionNode['product']>;
  } = {},
): ProductVersionNode {
  const { product, ...rest } = overrides;
  return {
    id,
    isPrimary: true,
    price: 3699,
    percentage: null,
    paymentStrategy: 'RECURRING',
    ...rest,
    product: {
      name: 'Mega 250',
      type: 'DEBIT',
      isArchived: false,
      numberOfRecurrences: null,
      productCategory: { type: 'INTERNET_PLAN' },
      ...product,
    },
  };
}

const seed = PROBE_SEED;

describe('CUSTOMER_SEEDS', () => {
  it('prefixes every account and subscription name and keeps them unique', () => {
    const names = CUSTOMER_SEEDS.flatMap((s) => [s.name, ...s.lines.map((line) => line.name)]);
    expect(names.every((name) => name.startsWith('[JV-POC] '))).toBe(true);
    expect(new Set(names).size).toBe(names.length);
  });

  it('seeds 6 to 8 accounts', () => {
    expect(CUSTOMER_SEEDS.length).toBeGreaterThanOrEqual(6);
    expect(CUSTOMER_SEEDS.length).toBeLessThanOrEqual(8);
  });

  it('builds the pricing overrides from the chosen version', () => {
    const overrides = CUSTOMER_SEEDS.flatMap((s) =>
      s.lines.map((line) => line.overrides?.(version('pv', { price: 5799 }))),
    ).filter(Boolean);
    expect(overrides).toEqual([
      { customPrice: { priceInCents: 4500, reason: '[JV-POC] seed test case' } },
      { discountedPrice: { priceInCents: 4349, reason: '[JV-POC] seed test case' } },
      { customPercent: { percent: 15, reason: '[JV-POC] seed test case' } },
      { quantity: 2 },
    ]);
  });

  it('starts with the ACTIVE internet plan probe', () => {
    expect(CUSTOMER_SEEDS[0]).toBe(PROBE_SEED);
    expect(seed.name).toBe('[JV-POC] Seed 01 — Active plan');
    expect(seed.lines).toMatchObject([{ role: 'internetPlan', status: 'ACTIVE' }]);
  });
});

describe('planAccount', () => {
  it('creates when no account has the exact name', () => {
    const accounts = [
      { id: 'a1', name: `${seed.name} ` },
      { id: 'a2', name: null },
    ];
    expect(planAccount(seed, accounts)).toEqual({ action: 'create' });
  });

  it('reuses the account with the exact name', () => {
    const account = { id: 'a1', name: seed.name };
    expect(planAccount(seed, [account])).toEqual({ action: 'existing', account });
  });

  it('refuses duplicates', () => {
    const accounts = [
      { id: 'a1', name: seed.name },
      { id: 'a2', name: seed.name },
    ];
    expect(() => planAccount(seed, accounts)).toThrow(/a1, a2/);
  });
});

describe('missingLines', () => {
  const routerSeed = CUSTOMER_SEEDS.find((s) => s.lines.some((line) => line.role === 'router'));
  if (!routerSeed) throw new Error('no router seed');
  const [routerLine, planLine] = routerSeed.lines;

  it('returns every line when the account has no subscriptions', () => {
    expect(missingLines(routerSeed, [])).toEqual(routerSeed.lines);
  });

  it('skips lines found by exact name, whatever their status', () => {
    const existing = [{ name: routerLine?.name ?? null, status: 'PENDING' as const }];
    expect(missingLines(routerSeed, existing)).toEqual([planLine]);
  });

  it('treats a cancelled subscription with the name as missing', () => {
    const existing = [
      { name: routerLine?.name ?? null, status: 'CANCELLED' as const },
      { name: planLine?.name ?? null, status: 'ACTIVE' as const },
    ];
    expect(missingLines(routerSeed, existing)).toEqual([routerLine]);
  });
});

describe('chooseProductVersions', () => {
  const versions = [
    version('pv-plan-old', { isPrimary: false }),
    version('pv-plan-free', { price: 0 }),
    version('pv-plan'),
    version('pv-plan-archived', { product: { isArchived: true } }),
    version('pv-router-once', {
      paymentStrategy: 'ONE_TIME',
      product: { name: 'McTest Router', productCategory: { type: 'OTHER' } },
    }),
    version('pv-router', {
      price: 450,
      product: { name: 'Router', productCategory: { type: 'OTHER' } },
    }),
    version('pv-discount-limited', {
      product: { type: 'DISCOUNT', numberOfRecurrences: 3, productCategory: { type: 'OTHER' } },
    }),
    version('pv-discount', {
      price: 1111,
      product: { type: 'DISCOUNT', productCategory: { type: 'OTHER' } },
    }),
  ];

  it('picks a usable, primary version for each role', () => {
    const chosen = chooseProductVersions(versions);
    expect(chosen.internetPlan?.id).toBe('pv-plan');
    expect(chosen.router?.id).toBe('pv-router');
    expect(chosen.discount?.id).toBe('pv-discount');
  });

  it('leaves percentDiscount empty without a percentage-based discount', () => {
    expect(chooseProductVersions(versions).percentDiscount).toBeUndefined();
  });

  it('picks a percentage-based discount for percentDiscount, even at price 0', () => {
    const percent = version('pv-percent', {
      price: 0,
      percentage: 10,
      product: { type: 'DISCOUNT', productCategory: { type: 'OTHER' } },
    });
    const chosen = chooseProductVersions([...versions, percent]);
    expect(chosen.percentDiscount?.id).toBe('pv-percent');
    expect(chosen.discount?.id).toBe('pv-discount');
  });

  it('returns nothing from an empty list', () => {
    expect(chooseProductVersions([])).toEqual({});
  });
});

describe('probeResult', () => {
  const name = seed.lines[0]?.name ?? null;

  it('is not run without the probe subscription', () => {
    expect(probeResult([{ name: 'other', status: 'PENDING' }])).toBe('not run');
  });

  it('is pending only when the probe subscription fell back to PENDING', () => {
    expect(probeResult([{ name, status: 'PENDING' }])).toBe('pending only');
  });

  it('allows ACTIVE when the probe subscription is active', () => {
    expect(probeResult([{ name, status: 'ACTIVE' }])).toBe('active allowed');
  });
});

describe('needsBillingCycle', () => {
  it('is false only when every line is PENDING', () => {
    const pending = CUSTOMER_SEEDS.find((s) => s.name.includes('Pending plan'));
    expect(pending && needsBillingCycle(pending)).toBe(false);
    expect(needsBillingCycle(PROBE_SEED)).toBe(true);
  });
});
