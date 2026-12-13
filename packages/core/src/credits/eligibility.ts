import type { CreditPolicy, NotCreditedReason, Subscription } from '@oca/shared';

export type Eligibility =
  { eligible: true } | { eligible: false; reason: NotCreditedReason; rejectedValue: string };

export type EligibilityInput = Pick<Subscription, 'status' | 'productVersion' | 'product'>;

export type EligibilityPolicy = Pick<
  CreditPolicy,
  | 'creditablePaymentStrategies'
  | 'creditableProductTypes'
  | 'creditableCategoryTypes'
  | 'excludedStatuses'
>;

export function checkEligibility(
  subscription: EligibilityInput,
  policy: EligibilityPolicy,
): Eligibility {
  const { status, productVersion, product } = subscription;
  const rules: { fails: boolean; reason: NotCreditedReason; value: string }[] = [
    {
      fails: !policy.creditablePaymentStrategies.includes(productVersion.paymentStrategy),
      reason: 'paymentStrategyNotCreditable',
      value: productVersion.paymentStrategy,
    },
    {
      fails: !policy.creditableProductTypes.includes(product.type),
      reason: 'productTypeNotCreditable',
      value: product.type,
    },
    {
      fails: !policy.creditableCategoryTypes.includes(product.categoryType),
      reason: 'categoryNotCreditable',
      value: product.categoryType,
    },
    { fails: status === 'UNKNOWN', reason: 'unknownStatus', value: status },
    { fails: policy.excludedStatuses.includes(status), reason: 'statusExcluded', value: status },
    {
      fails: productVersion.currency === 'UNKNOWN',
      reason: 'unknownCurrency',
      value: productVersion.currency,
    },
  ];
  const failed = rules.find((rule) => rule.fails);
  return failed
    ? { eligible: false, reason: failed.reason, rejectedValue: failed.value }
    : { eligible: true };
}
