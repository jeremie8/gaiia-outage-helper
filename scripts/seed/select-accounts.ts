import type {
  ProductCategoryType,
  ProductType,
  PaymentStrategy,
  Currency,
  SubscriptionStatus,
} from '../../apps/api/src/gaiia/generated/graphql.js';

export const SEED_PREFIX = '[JV-POC]';

export interface CandidateSubscription {
  status: SubscriptionStatus;
  paymentStrategy: PaymentStrategy;
  activatedAt: string | null;
  currency: Currency;
  productName: string;
  productType: ProductType;
  categoryType: ProductCategoryType;
}

export interface CandidateAccount {
  id: string;
  readableId: number;
  displayName: string;
  smsEnabled: boolean;
  emailEnabled: boolean;
  billingPeriodDay: number | null;
  subscriptions: CandidateSubscription[];
}

interface Criterion {
  label: string;
  matches: (account: CandidateAccount) => boolean;
}

const hasSubscription =
  (predicate: (subscription: CandidateSubscription) => boolean) => (account: CandidateAccount) =>
    account.subscriptions.some(predicate);

// Rarest first, so the few accounts holding a rare trait are picked for it.
export const CRITERIA: readonly Criterion[] = [
  {
    label: 'Router line',
    matches: hasSubscription(
      (s) =>
        s.productType === 'DEBIT' && s.categoryType === 'OTHER' && /router/i.test(s.productName),
    ),
  },
  { label: 'discount line', matches: hasSubscription((s) => s.productType === 'DISCOUNT') },
  { label: 'suspended subscription', matches: hasSubscription((s) => s.status === 'SUSPENDED') },
  { label: 'pending subscription', matches: hasSubscription((s) => s.status === 'PENDING') },
  { label: 'cancelled subscription', matches: hasSubscription((s) => s.status === 'CANCELLED') },
  { label: 'opted out of SMS and email', matches: (a) => !a.smsEnabled && !a.emailEnabled },
  { label: 'SMS + email', matches: (a) => a.smsEnabled && a.emailEnabled },
  { label: 'email only', matches: (a) => !a.smsEnabled && a.emailEnabled },
  { label: 'billingPeriodDay set', matches: (a) => a.billingPeriodDay !== null },
  { label: 'billingPeriodDay null', matches: (a) => a.billingPeriodDay === null },
  {
    label: 'active internet plan',
    matches: hasSubscription((s) => s.status === 'ACTIVE' && s.categoryType === 'INTERNET_PLAN'),
  },
];

export interface SelectedAccount {
  account: CandidateAccount;
  pickedFor: string;
  traits: string[];
}

export interface AccountSelection {
  selected: SelectedAccount[];
  missing: string[];
}

export function selectAccounts(
  accounts: CandidateAccount[],
  alreadyImpacted: ReadonlySet<string>,
): AccountSelection {
  const candidates = accounts
    .filter((account) => !account.displayName.startsWith(SEED_PREFIX))
    .sort((a, b) => {
      const impactedFirst = Number(alreadyImpacted.has(b.id)) - Number(alreadyImpacted.has(a.id));
      return impactedFirst || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    });
  const selected: SelectedAccount[] = [];
  const missing: string[] = [];
  for (const criterion of CRITERIA) {
    const pick = candidates.find(
      (account) => criterion.matches(account) && !selected.some((s) => s.account.id === account.id),
    );
    if (pick) {
      const traits = CRITERIA.filter((c) => c.matches(pick)).map((c) => c.label);
      selected.push({ account: pick, pickedFor: criterion.label, traits });
    } else if (!selected.some((s) => criterion.matches(s.account))) {
      missing.push(criterion.label);
    }
  }
  return { selected, missing };
}
