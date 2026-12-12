import { z } from 'zod';

export const idSchema = z.string().min(1);
export const isoDateTimeSchema = z.iso.datetime({ offset: true });
export const centsSchema = z.number().int().nonnegative();

// gaiia may add enum values: unknown strings fall back, non-strings still fail.
function withFallback<Value extends string>(known: z.ZodType<Value>, fallback: NoInfer<Value>) {
  return z.string().transform((value) => {
    const result = known.safeParse(value);
    return result.success ? result.data : fallback;
  });
}

export const currencyEnum = z.enum(['CAD', 'USD', 'ARS', 'COP', 'BMD', 'GBP', 'EUR', 'UNKNOWN']);
export const currencySchema = withFallback(currencyEnum, 'UNKNOWN');
export type Currency = z.infer<typeof currencySchema>;

export const incidentStatusSchema = withFallback(
  z.enum(['ONGOING', 'RESOLVED', 'POTENTIAL', 'UNKNOWN']),
  'UNKNOWN',
);
export type IncidentStatus = z.infer<typeof incidentStatusSchema>;

export const incidentSeveritySchema = withFallback(
  z.enum(['CRITICAL', 'HIGH', 'NORMAL', 'LOW', 'UNKNOWN']),
  'UNKNOWN',
);
export type IncidentSeverity = z.infer<typeof incidentSeveritySchema>;

export const subscriptionStatusEnum = z.enum([
  'PENDING',
  'ACTIVE',
  'SUSPENDED',
  'CANCELLED',
  'UNKNOWN',
]);
export const subscriptionStatusSchema = withFallback(subscriptionStatusEnum, 'UNKNOWN');
export type SubscriptionStatus = z.infer<typeof subscriptionStatusSchema>;

export const paymentStrategyEnum = z.enum(['ONE_TIME', 'RECURRING', 'PREPAID', 'UNKNOWN']);
export const paymentStrategySchema = withFallback(paymentStrategyEnum, 'UNKNOWN');
export type PaymentStrategy = z.infer<typeof paymentStrategySchema>;

export const usageTypeSchema = withFallback(z.enum(['LICENSED', 'METERED', 'UNKNOWN']), 'UNKNOWN');
export type UsageType = z.infer<typeof usageTypeSchema>;

export const productTypeEnum = z.enum(['DEBIT', 'DISCOUNT', 'FEE', 'UNKNOWN']);
export const productTypeSchema = withFallback(productTypeEnum, 'UNKNOWN');
export type ProductType = z.infer<typeof productTypeSchema>;

export const productCategoryTypeEnum = z.enum([
  'INTERNET_PLAN',
  'MOBILE_PLAN',
  'MOBILE_ADD_ON',
  'OTHER',
  'VOICE_PLAN',
  'TV_PLAN',
  'TV_ADD_ON',
]);
export const productCategoryTypeSchema = withFallback(productCategoryTypeEnum, 'OTHER');
export type ProductCategoryType = z.infer<typeof productCategoryTypeSchema>;

export const incidentSchema = z.object({
  id: idSchema,
  readableId: z.number().int(),
  name: z.string(),
  status: incidentStatusSchema,
  severity: incidentSeveritySchema,
  startedAt: isoDateTimeSchema,
  resolvedAt: isoDateTimeSchema.nullable(),
  estimatedResolvedAt: isoDateTimeSchema.nullable(),
  impactedAccountIds: z.array(idSchema),
});
export type Incident = z.infer<typeof incidentSchema>;

export const accountSchema = z.object({
  id: idSchema,
  readableId: z.number().int(),
  displayName: z.string(),
  billingPeriodDay: z.number().int().min(1).max(31).nullable(),
  billingCycleEnabled: z.boolean(),
  communicationPreferences: z.object({
    email: z.boolean(),
    sms: z.boolean(),
  }),
  primaryContact: z.object({
    email: z
      .string()
      .nullish()
      .transform((email) => email?.trim() || null),
    mobilePhone: z.string().nullable(),
    communicationTypeSubscriptions: z.array(z.string()),
  }),
});
export type Account = z.infer<typeof accountSchema>;

export const subscriptionSchema = z.object({
  id: idSchema,
  accountId: idSchema,
  status: subscriptionStatusSchema,
  quantity: z.number().int().nonnegative(),
  activatedAt: isoDateTimeSchema.nullable(),
  suspendedAt: isoDateTimeSchema.nullable(),
  unassignedAt: isoDateTimeSchema.nullable(),
  customPriceCents: centsSchema.nullable(),
  discountedPriceCents: centsSchema.nullable(),
  customPercent: z.number().nullable(),
  productVersion: z.object({
    id: idSchema,
    priceCents: centsSchema,
    currency: currencySchema,
    paymentStrategy: paymentStrategySchema,
    usageType: usageTypeSchema.nullable(),
  }),
  product: z.object({
    name: z.string(),
    type: productTypeSchema,
    categoryName: z.string(),
    categoryType: productCategoryTypeSchema,
  }),
});
export type Subscription = z.infer<typeof subscriptionSchema>;

export const incidentContextSchema = z.object({
  incident: incidentSchema,
  accounts: z.array(accountSchema),
  subscriptions: z.array(subscriptionSchema),
  fetchedAt: isoDateTimeSchema,
});
export type IncidentContext = z.infer<typeof incidentContextSchema>;
