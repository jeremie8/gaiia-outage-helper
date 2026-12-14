import { z } from 'zod';
import { totalsByCurrencySchema } from './credit.js';
import {
  centsSchema,
  currencyEnum,
  idSchema,
  incidentContextSchema,
  incidentSchema,
  isoDateTimeSchema,
} from './domain.js';
import { creditPolicySchema } from './policy.js';

export const dataSourceKindSchema = z.enum(['live', 'mock']);
export type DataSourceKind = z.infer<typeof dataSourceKindSchema>;

export const healthResponseSchema = z.object({
  ok: z.literal(true),
  dataSource: dataSourceKindSchema,
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export function parseHealthResponse(input: unknown): HealthResponse {
  return healthResponseSchema.parse(input);
}

export const incidentSummarySchema = incidentSchema
  .pick({
    id: true,
    readableId: true,
    name: true,
    status: true,
    severity: true,
    startedAt: true,
    resolvedAt: true,
  })
  .extend({ impactedAccountCount: z.number().int().nonnegative() });
export type IncidentSummary = z.infer<typeof incidentSummarySchema>;

export const incidentListResponseSchema = z.array(incidentSummarySchema);
export type IncidentListResponse = z.infer<typeof incidentListResponseSchema>;

export const creditRunSchema = z.object({
  id: idSchema,
  incidentId: idSchema,
  runNumber: z.number().int().positive(),
  approvedAt: isoDateTimeSchema,
  incidentSnapshot: z.object({
    name: z.string(),
    startedAt: isoDateTimeSchema,
    resolvedAt: isoDateTimeSchema,
    impactedAccountIds: z.array(idSchema),
  }),
  policy: creditPolicySchema,
  // creditCents is this run's delta, so summing runs gives "previously credited".
  lines: z.array(
    z.object({
      accountId: idSchema,
      subscriptionId: idSchema,
      creditCents: centsSchema,
      currency: currencyEnum,
      explanation: z.string(),
    }),
  ),
  excludedAccountIds: z.array(idSchema),
  totals: totalsByCurrencySchema,
});
export type CreditRun = z.infer<typeof creditRunSchema>;

export const creditRunSummarySchema = creditRunSchema.pick({
  id: true,
  incidentId: true,
  runNumber: true,
  approvedAt: true,
  totals: true,
});
export type CreditRunSummary = z.infer<typeof creditRunSummarySchema>;

export const incidentContextResponseSchema = incidentContextSchema.extend({
  warnings: z.array(z.object({ code: z.string(), message: z.string() })).default([]),
  // Full runs, not summaries: applyPriorRuns needs their lines to compute deltas in the browser.
  priorRuns: z.array(creditRunSchema),
});
export type IncidentContextResponse = z.infer<typeof incidentContextResponseSchema>;

export const noticeTemplatesSchema = z.object({
  email: z.object({ subject: z.string(), body: z.string() }),
  sms: z.object({ body: z.string() }),
});
export type NoticeTemplates = z.infer<typeof noticeTemplatesSchema>;

export const noticeSchema = z.discriminatedUnion('channel', [
  z.object({
    accountId: idSchema,
    channel: z.literal('email'),
    subject: z.string(),
    body: z.string(),
  }),
  z.object({ accountId: idSchema, channel: z.literal('sms'), body: z.string().max(160) }),
  z.object({
    accountId: idSchema,
    channel: z.literal('skipped'),
    skipReason: z.enum(['opted-out', 'no-contact-point']),
    body: z.string(),
  }),
]);
export type Notice = z.infer<typeof noticeSchema>;

export const approveRequestSchema = z.object({
  policy: creditPolicySchema,
  notices: z.array(noticeSchema).default([]),
  excludedAccountIds: z.array(idSchema),
  expectedTotalsByCurrency: totalsByCurrencySchema,
});
export type ApproveRequest = z.input<typeof approveRequestSchema>;

export const noteResultSchema = z.object({
  accountId: idSchema,
  status: z.enum(['created', 'already-existed', 'failed']),
  notice: z.enum(['email', 'sms', 'none']).default('none'),
  message: z.string().optional(),
});
export type NoteResult = z.infer<typeof noteResultSchema>;

export const approveResponseSchema = z.object({
  runRef: z.string().min(1),
  csv: z.string(),
  csvFileName: z.string().min(1),
  notes: z.array(noteResultSchema),
});
export type ApproveResponse = z.infer<typeof approveResponseSchema>;

export const totalsMismatchErrorSchema = z.object({
  error: z.literal('TOTALS_MISMATCH'),
  serverTotals: totalsByCurrencySchema,
});
export type TotalsMismatchError = z.infer<typeof totalsMismatchErrorSchema>;

export const apiErrorSchema = z.object({
  error: z.enum([
    'INVALID_REQUEST',
    'INCIDENT_NOT_FOUND',
    'INCIDENT_NOT_RESOLVED',
    'RUN_NOT_FOUND',
    'RATE_LIMITED',
    'UPSTREAM_ERROR',
  ]),
  retryAt: isoDateTimeSchema.optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export const resetIncompleteErrorSchema = z.object({
  error: z.literal('RESET_INCOMPLETE'),
  deletedNotes: z.number().int().nonnegative(),
  failedNotes: z.number().int().nonnegative(),
});
export const apiErrorResponseSchema = z.union([
  totalsMismatchErrorSchema,
  apiErrorSchema,
  resetIncompleteErrorSchema,
]);
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;

export const resetTestDataResponseSchema = z.object({
  deletedNotes: z.number().int().nonnegative(),
  clearedRuns: z.number().int().nonnegative(),
});
