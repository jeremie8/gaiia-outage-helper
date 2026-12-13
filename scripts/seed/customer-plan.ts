import type {
  BillingSubscriptionInput,
  SeedProductVersionsQuery,
  SubscriptionStatus,
} from '../../apps/api/src/gaiia/generated/graphql.js';
import { SEED_PREFIX } from './select-accounts.js';

export type ProductVersionNode = SeedProductVersionsQuery['productVersions']['nodes'][number];
const PRODUCT_ROLES = ['internetPlan', 'router', 'discount', 'percentDiscount'] as const;
export type ProductRole = (typeof PRODUCT_ROLES)[number];
export type Preferences = 'email only' | 'SMS + email' | 'opted out';

type Overrides = Pick<
  BillingSubscriptionInput,
  'quantity' | 'customPrice' | 'discountedPrice' | 'customPercent'
>;

export interface LineSeed {
  name: string;
  role: ProductRole;
  status: SubscriptionStatus;
  overrides?: (version: ProductVersionNode) => Overrides;
}

export interface CustomerSeed {
  number: string;
  name: string;
  preferences: Preferences;
  lines: LineSeed[];
}

const REASON = `${SEED_PREFIX} seed test case`;

function customer(
  number: string,
  label: string,
  slug: string,
  preferences: Preferences,
  lines: Omit<LineSeed, 'name'>[],
): CustomerSeed {
  const base = `${SEED_PREFIX} seed-${number}-${slug}`;
  return {
    number,
    name: `${SEED_PREFIX} Seed ${number} — ${label}`,
    preferences,
    lines: lines.map((line, i) => ({ ...line, name: i === 0 ? base : `${base}-${line.role}` })),
  };
}

const plan = (status: SubscriptionStatus, overrides?: LineSeed['overrides']) => ({
  role: 'internetPlan' as const,
  status,
  overrides,
});

// Probes whether new accounts can hold non-PENDING subscriptions (billing cycle).
export const PROBE_SEED = customer('01', 'Active plan', 'active-plan', 'email only', [
  plan('ACTIVE'),
]);

// Numbers are part of names already in the sandbox; don't renumber.
export const CUSTOMER_SEEDS: readonly CustomerSeed[] = [
  PROBE_SEED,
  customer('02', 'Custom price', 'custom-price', 'SMS + email', [
    plan('ACTIVE', () => ({ customPrice: { priceInCents: 4500, reason: REASON } })),
  ]),
  customer('03', 'Discounted price', 'discounted-price', 'opted out', [
    plan('ACTIVE', (v) => ({
      discountedPrice: { priceInCents: Math.floor(v.price * 0.75), reason: REASON },
    })),
  ]),
  customer('05', 'Custom percent', 'custom-percent', 'SMS + email', [
    {
      role: 'percentDiscount',
      status: 'ACTIVE',
      overrides: () => ({ customPercent: { percent: 15, reason: REASON } }),
    },
    plan('ACTIVE'),
  ]),
  customer('06', 'Pending plan', 'pending-plan', 'opted out', [plan('PENDING')]),
  customer('07', 'Suspended plan', 'suspended-plan', 'email only', [plan('SUSPENDED')]),
  customer('08', 'Router line ×2', 'router-line-qty-2', 'SMS + email', [
    { role: 'router', status: 'ACTIVE', overrides: () => ({ quantity: 2 }) },
    plan('ACTIVE'),
  ]),
  customer('09', 'Discount line', 'discount-line', 'opted out', [
    { role: 'discount', status: 'ACTIVE' },
    plan('ACTIVE'),
  ]),
];

const ROLE_MATCHERS: Record<ProductRole, (v: ProductVersionNode) => boolean> = {
  internetPlan: (v) =>
    v.product.type === 'DEBIT' && v.product.productCategory.type === 'INTERNET_PLAN',
  router: (v) =>
    v.product.type === 'DEBIT' &&
    v.product.productCategory.type === 'OTHER' &&
    /router/i.test(v.product.name),
  discount: (v) => v.product.type === 'DISCOUNT' && v.percentage === null,
  percentDiscount: (v) => v.product.type === 'DISCOUNT' && v.percentage !== null,
};

// A free base price would make the custom and discounted price cases meaningless.
const isUsable = (v: ProductVersionNode) =>
  !v.product.isArchived &&
  v.paymentStrategy === 'RECURRING' &&
  v.product.numberOfRecurrences === null &&
  (v.percentage !== null || v.price > 0);

export function chooseProductVersions(
  versions: readonly ProductVersionNode[],
): Partial<Record<ProductRole, ProductVersionNode>> {
  const ranked = versions
    .filter(isUsable)
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || (a.id < b.id ? -1 : 1));
  const chosen: Partial<Record<ProductRole, ProductVersionNode>> = {};
  for (const role of PRODUCT_ROLES) {
    const match = ranked.find(ROLE_MATCHERS[role]);
    if (match) chosen[role] = match;
  }
  return chosen;
}

export interface ExistingAccount {
  id: string;
  name: string | null;
}

export type AccountPlan<T> = { action: 'create' } | { action: 'existing'; account: T };

export function planAccount<T extends ExistingAccount>(
  seed: CustomerSeed,
  accounts: readonly T[],
): AccountPlan<T> {
  const matches = accounts.filter((account) => account.name === seed.name);
  if (matches.length > 1) {
    const ids = matches.map((account) => account.id).join(', ');
    throw new Error(`Found ${matches.length} accounts named "${seed.name}" (${ids}); keep one.`);
  }
  const [existing] = matches;
  return existing ? { action: 'existing', account: existing } : { action: 'create' };
}

export interface ExistingSubscription {
  name: string | null;
  status: SubscriptionStatus;
}

export function missingLines(
  seed: CustomerSeed,
  subscriptions: readonly ExistingSubscription[],
): LineSeed[] {
  const present = new Set(subscriptions.filter((s) => s.status !== 'CANCELLED').map((s) => s.name));
  return seed.lines.filter((line) => !present.has(line.name));
}

export type ProbeResult = 'not run' | 'active allowed' | 'pending only';

export function probeResult(subscriptions: readonly ExistingSubscription[]): ProbeResult {
  const probeLine = subscriptions.find((s) => s.name === PROBE_SEED.lines[0]?.name);
  if (!probeLine) return 'not run';
  return probeLine.status === 'PENDING' ? 'pending only' : 'active allowed';
}

export const needsBillingCycle = (seed: CustomerSeed) =>
  seed.lines.some((line) => line.status !== 'PENDING');
