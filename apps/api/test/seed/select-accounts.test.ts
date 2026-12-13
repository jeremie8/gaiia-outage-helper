import { describe, expect, it } from 'vitest';
import {
  CRITERIA,
  selectAccounts,
  type CandidateAccount,
  type CandidateSubscription,
} from '../../../../scripts/seed/select-accounts.js';

const plan = (overrides: Partial<CandidateSubscription> = {}): CandidateSubscription => ({
  status: 'ACTIVE',
  paymentStrategy: 'RECURRING',
  activatedAt: '2020-01-01T00:00:00Z',
  currency: 'USD',
  productName: 'Super 500',
  productType: 'DEBIT',
  categoryType: 'INTERNET_PLAN',
  ...overrides,
});

const account = (id: string, overrides: Partial<CandidateAccount> = {}): CandidateAccount => ({
  id,
  readableId: 1,
  displayName: `Customer ${id}`,
  smsEnabled: false,
  emailEnabled: true,
  billingPeriodDay: null,
  subscriptions: [plan()],
  ...overrides,
});

const sandbox: CandidateAccount[] = [
  account('a01', {
    subscriptions: [plan(), plan({ productName: 'Router', categoryType: 'OTHER' })],
    billingPeriodDay: 1,
  }),
  account('a02', {
    subscriptions: [
      plan({ productName: 'Mega 250' }),
      plan({
        status: 'SUSPENDED',
        productName: 'test',
        productType: 'DISCOUNT',
        categoryType: 'OTHER',
      }),
    ],
  }),
  account('a03', { subscriptions: [plan({ status: 'PENDING' })], smsEnabled: true }),
  account('a04', { subscriptions: [plan({ status: 'CANCELLED' })] }),
  account('a05', { emailEnabled: false }),
  account('a06', { smsEnabled: true, billingPeriodDay: 28 }),
  account('a07'),
  account('a08', { billingPeriodDay: 5 }),
  account('a09'),
  account('a10'),
  account('a11'),
  account('a12', {
    displayName: '[JV-POC] Seed 01 — router',
    subscriptions: [plan({ productName: 'Router', categoryType: 'OTHER' })],
  }),
];

describe('selectAccounts', () => {
  it('covers every criterion with 8 to 12 distinct accounts', () => {
    const { selected, missing } = selectAccounts(sandbox, new Set());
    expect(missing).toEqual([]);
    expect(selected.length).toBeGreaterThanOrEqual(8);
    expect(selected.length).toBeLessThanOrEqual(12);
    expect(new Set(selected.map((s) => s.account.id)).size).toBe(selected.length);
    for (const criterion of CRITERIA) {
      expect(selected.some((s) => s.traits.includes(criterion.label))).toBe(true);
    }
    expect(selected.find((s) => s.pickedFor === 'Router line')?.account.id).toBe('a01');
    expect(selected.find((s) => s.pickedFor === 'discount line')?.account.id).toBe('a02');
  });

  it('never picks seeded [JV-POC] accounts', () => {
    const ids = selectAccounts(sandbox, new Set()).selected.map((s) => s.account.id);
    expect(ids).not.toContain('a12');
  });

  it('is stable regardless of input order', () => {
    const forward = selectAccounts(sandbox, new Set()).selected.map((s) => s.account.id);
    const reversed = selectAccounts([...sandbox].reverse(), new Set()).selected.map(
      (s) => s.account.id,
    );
    expect(reversed).toEqual(forward);
  });

  it('prefers accounts already impacted, so a re-run adds nothing new', () => {
    const { selected } = selectAccounts(sandbox, new Set(['a11']));
    expect(selected).toHaveLength(selectAccounts(sandbox, new Set()).selected.length);
    expect(selected.find((s) => s.pickedFor === 'email only')?.account.id).toBe('a11');
  });

  it('reports criteria no account satisfies', () => {
    const { missing } = selectAccounts([account('a07')], new Set());
    expect(missing).toContain('Router line');
    expect(missing).not.toContain('email only');
  });
});
