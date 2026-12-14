import { z } from 'zod';
import {
  paymentStrategyEnum,
  productCategoryTypeEnum,
  productTypeEnum,
  subscriptionStatusEnum,
} from './domain.js';

export const noBillingPeriodFallbackSchema = z.enum(['calendarMonth', 'fixed30Days']);
export type NoBillingPeriodFallback = z.infer<typeof noBillingPeriodFallbackSchema>;

export const creditPolicySchema = z.strictObject({
  minimumOutageHours: z.number().nonnegative(),
  roundUpToWholeDays: z.boolean(),
  capAtOneBillingPeriod: z.boolean(),
  creditablePaymentStrategies: z.array(paymentStrategyEnum).readonly(),
  creditableProductTypes: z.array(productTypeEnum).readonly(),
  creditableCategoryTypes: z.array(productCategoryTypeEnum).readonly(),
  excludedStatuses: z.array(subscriptionStatusEnum).readonly(),
  noBillingPeriodFallback: noBillingPeriodFallbackSchema,
  noticeRequiredContactSubscription: z.string().min(1).nullable(),
});
export type CreditPolicy = z.infer<typeof creditPolicySchema>;

export const policySettingsSchema = z.object({
  policy: creditPolicySchema,
  source: z.enum(['config', 'global', 'incident']),
});
export type PolicySettings = z.infer<typeof policySettingsSchema>;

export const creditPolicyOverrideSchema = creditPolicySchema.partial();
export type CreditPolicyOverride = z.infer<typeof creditPolicyOverrideSchema>;

export const DEFAULT_POLICY: Readonly<CreditPolicy> = Object.freeze(
  creditPolicySchema.parse({
    minimumOutageHours: 4,
    roundUpToWholeDays: true,
    capAtOneBillingPeriod: true,
    creditablePaymentStrategies: ['RECURRING'],
    creditableProductTypes: ['DEBIT'],
    creditableCategoryTypes: [
      'INTERNET_PLAN',
      'MOBILE_PLAN',
      'MOBILE_ADD_ON',
      'VOICE_PLAN',
      'TV_PLAN',
      'TV_ADD_ON',
    ],
    excludedStatuses: ['PENDING'],
    noBillingPeriodFallback: 'calendarMonth',
    noticeRequiredContactSubscription: null,
  }),
);

export function mergePolicy(override: CreditPolicyOverride): CreditPolicy {
  const defined = Object.fromEntries(
    Object.entries(creditPolicyOverrideSchema.parse(override)).filter(
      ([, value]) => value !== undefined,
    ),
  );
  return creditPolicySchema.parse({ ...DEFAULT_POLICY, ...defined });
}
