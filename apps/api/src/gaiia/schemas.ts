import { z } from 'zod';

const nullableString = z.string().nullable();
const pageInfo = z.object({ hasNextPage: z.boolean(), endCursor: nullableString });
const connection = <T extends z.ZodType>(node: T) => z.object({ nodes: z.array(node), pageInfo });

export const incidentHeaderSchema = z.object({
  id: z.string(),
  readableId: z.number(),
  name: z.string(),
  status: z.string(),
  severity: z.string(),
  startedAt: z.string(),
  resolvedAt: nullableString,
  estimatedResolvedAt: nullableString,
});
export const listIncidentsSchema = z.object({ incidents: connection(z.unknown()) });
export const incidentRowSchema = incidentHeaderSchema.extend({
  impactedAccounts: z.object({ totalCount: z.number() }),
});
export const incidentResponseSchema = z.object({
  incident: incidentHeaderSchema.extend({ impactedAccounts: connection(z.unknown()) }),
});
export const accountResponseSchema = z
  .object({ account: z.unknown() })
  .refine((data) => Object.hasOwn(data, 'account'));
export const accountPageSchema = z.object({
  id: z.string(),
  readableId: z.number(),
  displayName: z.string(),
  communicationPreferences: z.object({
    smsMessagingEnabled: z.boolean(),
    emailMessagingEnabled: z.boolean(),
  }),
  primaryContact: z.object({
    email: z.string().nullish(),
    mobilePhone: nullableString,
    communicationTypeSubscriptions: z.array(z.string()),
  }),
  billingSettings: z.object({
    billingCycleEnabled: z.boolean(),
    billingPeriodDay: z.number().nullable(),
  }),
  billingSubscriptions: connection(z.unknown()),
});
export const subscriptionWireSchema = z.object({
  id: z.string(),
  status: z.string(),
  quantity: z.number(),
  activatedAt: nullableString,
  suspendedAt: nullableString,
  unassignedAt: nullableString,
  customPrice: z.object({ priceInCents: z.number() }).passthrough().nullable(),
  discountedPrice: z.object({ priceInCents: z.number() }).passthrough().nullable(),
  customPercent: z.object({ percent: z.number() }).passthrough().nullable(),
  productVersion: z.object({
    id: z.string(),
    price: z.number(),
    currency: z.string(),
    paymentStrategy: z.string(),
    usageType: z.string().nullable(),
    product: z.object({
      name: z.string(),
      type: z.string(),
      productCategory: z.object({ name: z.string(), type: z.string() }),
    }),
  }),
});
const note = z.object({ id: z.string(), content: z.string() });
export const accountNotesSchema = z.object({
  account: z.object({ notes: connection(note) }).nullable(),
});
export const createNoteSchema = z.object({ createNote: z.object({ note: note.nullable() }) });
