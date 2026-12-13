import { z } from 'zod';
import { centsSchema, currencyEnum, idSchema, isoDateTimeSchema } from './domain.js';
import { creditPolicySchema } from './policy.js';

export const totalsByCurrencySchema = z.partialRecord(
  currencyEnum.exclude(['UNKNOWN']),
  centsSchema,
);
export type TotalsByCurrency = z.infer<typeof totalsByCurrencySchema>;

export const notCreditedReasonSchema = z.enum([
  'paymentStrategyNotCreditable',
  'productTypeNotCreditable',
  'categoryNotCreditable',
  'statusExcluded',
  'unknownStatus',
  'unknownCurrency',
  'notInService',
  'underMinimum',
]);
export type NotCreditedReason = z.infer<typeof notCreditedReasonSchema>;

const hoursSchema = z.number().nonnegative();

export const explanationStepSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('price'),
    source: z.enum(['customPrice', 'discountedPrice', 'listPrice']),
    unitPriceCents: centsSchema,
    quantity: z.number().int().nonnegative(),
    monthlyPriceCents: centsSchema,
  }),
  z.object({
    kind: z.literal('outageWindow'),
    startedAt: isoDateTimeSchema,
    endedAt: isoDateTimeSchema,
    hours: hoursSchema,
    provisional: z.boolean(),
  }),
  z.object({
    kind: z.literal('serviceOverlap'),
    serviceStartAt: isoDateTimeSchema.nullable(),
    serviceEndAt: isoDateTimeSchema.nullable(),
    affectedHours: hoursSchema,
    wholeWindow: z.boolean(),
  }),
  z.object({
    kind: z.literal('rounding'),
    affectedHours: hoursSchema,
    creditedDays: z.number().nonnegative(),
    roundedUp: z.boolean(),
  }),
  z.object({
    kind: z.literal('billingPeriod'),
    periodStart: isoDateTimeSchema,
    // Exclusive: Jun 1 → Jul 1 is the 30-day June period.
    periodEnd: isoDateTimeSchema,
    periodDays: z.number().int().positive(),
    source: z.enum(['billingPeriodDay', 'calendarMonth', 'fixed30Days']),
  }),
  z.object({
    kind: z.literal('proration'),
    monthlyPriceCents: centsSchema,
    creditedDays: z.number().nonnegative(),
    periodDays: z.number().int().positive(),
    rawCents: z.number().nonnegative(),
    roundedCents: centsSchema,
  }),
  z.object({
    kind: z.literal('cap'),
    uncappedCents: centsSchema,
    capCents: centsSchema,
  }),
  z.object({
    kind: z.literal('notCredited'),
    reason: notCreditedReasonSchema,
    rejectedValue: z.string().optional(),
    minimumHours: hoursSchema.optional(),
  }),
]);
export type ExplanationStep = z.infer<typeof explanationStepSchema>;

export const creditWarningSchema = z.enum(['customPercentIgnored', 'missingEndDate']);
export type CreditWarning = z.infer<typeof creditWarningSchema>;

export const creditLineSchema = z
  .object({
    subscriptionId: idSchema,
    accountId: idSchema,
    productName: z.string(),
    currency: currencyEnum,
    monthlyPriceCents: centsSchema,
    affectedHours: hoursSchema,
    creditedDays: z.number().nonnegative(),
    periodDays: z.number().int().nonnegative(),
    creditCents: centsSchema,
    credited: z.boolean(),
    reason: notCreditedReasonSchema.nullable(),
    steps: z.array(explanationStepSchema),
    warnings: z
      .array(z.unknown())
      .default([])
      .transform((values) =>
        values.flatMap((value) => {
          const parsed = creditWarningSchema.safeParse(value);
          return parsed.success ? [parsed.data] : [];
        }),
      ),
    previouslyCreditedCents: centsSchema.optional(),
    deltaCents: centsSchema.optional(),
  })
  .refine(
    (line) => line.credited === (line.reason === null) && (line.credited || line.creditCents === 0),
    {
      message: 'a not-credited line has a reason and 0 cents; a credited line has no reason',
      path: ['reason'],
    },
  )
  .refine((line) => !line.credited || line.currency !== 'UNKNOWN', {
    message: 'a line in an unknown currency cannot be credited',
    path: ['currency'],
  });
export type CreditLine = z.infer<typeof creditLineSchema>;

export const accountCreditSchema = z.object({
  accountId: idSchema,
  lines: z.array(creditLineSchema),
  totalsByCurrency: totalsByCurrencySchema,
});
export type AccountCredit = z.infer<typeof accountCreditSchema>;

export const creditResultSchema = z.object({
  incidentId: idSchema,
  policy: creditPolicySchema,
  accounts: z.array(accountCreditSchema),
  totalsByCurrency: totalsByCurrencySchema,
  computedForWindow: z.object({
    startedAt: isoDateTimeSchema,
    endedAt: isoDateTimeSchema,
    provisional: z.boolean(),
  }),
});
export type CreditResult = z.infer<typeof creditResultSchema>;
