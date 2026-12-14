import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  apiErrorResponseSchema,
  apiErrorSchema,
  approveRequestSchema,
  noteResultSchema,
  approveResponseSchema,
  creditPolicySchema,
  creditRunSchema,
  creditRunSummarySchema,
  DEFAULT_POLICY,
  incidentContextResponseSchema,
  incidentListResponseSchema,
  noticeSchema,
  parseHealthResponse,
  totalsMismatchErrorSchema,
  type CreditRun,
} from './index.js';

function firstIssuePath(schema: z.ZodType, input: unknown): PropertyKey[] | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.path;
}

describe('parseHealthResponse', () => {
  it('accepts a valid health payload', () => {
    expect(parseHealthResponse({ ok: true, dataSource: 'mock' })).toEqual({
      ok: true,
      dataSource: 'mock',
    });
  });

  it('rejects an unknown data source', () => {
    expect(() => parseHealthResponse({ ok: true, dataSource: 'staging' })).toThrow();
  });
});

const run: CreditRun = {
  id: 'run_1',
  incidentId: 'inc_1',
  runNumber: 1,
  approvedAt: '2026-06-14T10:00:00.000Z',
  incidentSnapshot: {
    name: '[JV-POC] Fiber cut',
    startedAt: '2026-06-10T00:00:00.000Z',
    resolvedAt: '2026-06-13T00:00:00.000Z',
    impactedAccountIds: ['acc_1', 'acc_2'],
  },
  policy: DEFAULT_POLICY,
  lines: [
    {
      accountId: 'acc_1',
      subscriptionId: 'sub_1',
      creditCents: 580,
      currency: 'USD',
      explanation: 'Super 500 — $57.99/month.',
    },
  ],
  excludedAccountIds: ['acc_2'],
  totals: { USD: 580 },
};

const incident = {
  id: 'inc_1',
  readableId: 3,
  name: '[JV-POC] Fiber cut',
  status: 'RESOLVED',
  severity: 'HIGH',
  startedAt: '2026-06-10T00:00:00.000Z',
  resolvedAt: '2026-06-13T00:00:00.000Z',
};

const cases: {
  name: string;
  schema: z.ZodType;
  valid: unknown;
  invalid: unknown;
  path: PropertyKey[];
}[] = [
  {
    name: 'policy response',
    schema: creditPolicySchema,
    valid: DEFAULT_POLICY,
    invalid: { ...DEFAULT_POLICY, minimumOutageHours: -1 },
    path: ['minimumOutageHours'],
  },
  {
    name: 'incident list',
    schema: incidentListResponseSchema,
    valid: [{ ...incident, impactedAccountCount: 2 }],
    invalid: [{ ...incident, impactedAccountCount: 1.5 }],
    path: [0, 'impactedAccountCount'],
  },
  {
    name: 'incident context response',
    schema: incidentContextResponseSchema,
    valid: {
      incident: { ...incident, estimatedResolvedAt: null, impactedAccountIds: [] },
      accounts: [],
      subscriptions: [],
      fetchedAt: '2026-06-14T09:30:00.000Z',
      warnings: [],
      priorRuns: [run],
    },
    invalid: {
      incident: { ...incident, estimatedResolvedAt: null, impactedAccountIds: [] },
      accounts: [],
      subscriptions: [],
      fetchedAt: '2026-06-14T09:30:00.000Z',
      priorRuns: [{ ...run, runNumber: 0 }],
    },
    path: ['priorRuns', 0, 'runNumber'],
  },
  {
    name: 'approve request',
    schema: approveRequestSchema,
    valid: {
      policy: DEFAULT_POLICY,
      notices: [],
      excludedAccountIds: ['acc_2'],
      expectedTotalsByCurrency: {},
    },
    invalid: {
      policy: DEFAULT_POLICY,
      excludedAccountIds: [''],
      expectedTotalsByCurrency: { USD: 580 },
    },
    path: ['excludedAccountIds', 0],
  },
  {
    name: 'approve response',
    schema: approveResponseSchema,
    valid: {
      runRef: 'OC-inc_1-R1',
      csv: 'run_ref\n',
      csvFileName: 'outage-credits-3-R1.csv',
      notes: [
        { accountId: 'acc_1', status: 'created', notice: 'none' },
        { accountId: 'acc_2', status: 'failed', message: 'gaiia returned 500', notice: 'none' },
      ],
    },
    invalid: {
      runRef: 'OC-inc_1-R1',
      csv: '',
      csvFileName: 'outage-credits-3-R1.csv',
      notes: [{ accountId: 'acc_1', status: 'skipped' }],
    },
    path: ['notes', 0, 'status'],
  },
  {
    name: 'totals mismatch error',
    schema: totalsMismatchErrorSchema,
    valid: { error: 'TOTALS_MISMATCH', serverTotals: { USD: 580 } },
    invalid: { error: 'MISMATCH', serverTotals: { USD: 580 } },
    path: ['error'],
  },
  {
    name: 'credit run',
    schema: creditRunSchema,
    valid: run,
    invalid: { ...run, incidentSnapshot: { ...run.incidentSnapshot, resolvedAt: null } },
    path: ['incidentSnapshot', 'resolvedAt'],
  },
  {
    name: 'credit run summary',
    schema: creditRunSummarySchema,
    valid: {
      id: 'run_1',
      incidentId: 'inc_1',
      runNumber: 2,
      approvedAt: run.approvedAt,
      totals: {},
    },
    invalid: { id: 'run_1', incidentId: 'inc_1', runNumber: 2, approvedAt: 'today', totals: {} },
    path: ['approvedAt'],
  },
  {
    name: 'email notice',
    schema: noticeSchema,
    valid: { accountId: 'acc_1', channel: 'email', subject: 'Service credit', body: 'Hi' },
    invalid: { accountId: 'acc_1', channel: 'email', body: 'Hi' },
    path: ['subject'],
  },
  {
    name: 'sms notice',
    schema: noticeSchema,
    valid: { accountId: 'acc_1', channel: 'sms', body: 'Hi' },
    invalid: { accountId: 'acc_1', channel: 'sms', body: 'x'.repeat(161) },
    path: ['body'],
  },
  {
    name: 'notice channel',
    schema: noticeSchema,
    valid: { accountId: 'acc_1', channel: 'sms', body: 'x'.repeat(160) },
    invalid: { accountId: 'acc_1', channel: 'fax', body: 'Hi' },
    path: ['channel'],
  },
  {
    name: 'api error response',
    schema: apiErrorResponseSchema,
    valid: { error: 'TOTALS_MISMATCH', serverTotals: { USD: 580 } },
    invalid: { error: 'TEAPOT' },
    path: [],
  },
  {
    name: 'api error',
    schema: apiErrorSchema,
    valid: { error: 'RATE_LIMITED', retryAt: '2026-06-14T10:00:30.000Z' },
    invalid: { error: 'RATE_LIMITED', retryAt: 'soon' },
    path: ['retryAt'],
  },
  {
    name: 'skipped notice',
    schema: noticeSchema,
    valid: { accountId: 'acc_1', channel: 'skipped', skipReason: 'opted-out', body: 'Hi' },
    invalid: { accountId: 'acc_1', channel: 'skipped', skipReason: 'busy', body: 'Hi' },
    path: ['skipReason'],
  },
];

describe('API contract schemas', () => {
  it.each(cases)('$name accepts a valid sample', ({ schema, valid }) => {
    expect(schema.parse(valid)).toEqual(valid);
  });

  it.each(cases)('$name rejects a wrong sample at its path', ({ schema, invalid, path }) => {
    expect(firstIssuePath(schema, invalid)).toEqual(path);
  });

  it('keeps the extra field out of the run summary', () => {
    expect(creditRunSummarySchema.parse(run)).not.toHaveProperty('lines');
  });
});

it('defaults notices on old approvals and notice channels on note results', () => {
  expect(
    approveRequestSchema.parse({
      policy: DEFAULT_POLICY,
      excludedAccountIds: [],
      expectedTotalsByCurrency: {},
    }).notices,
  ).toEqual([]);
  expect(noteResultSchema.parse({ accountId: 'a', status: 'created' }).notice).toBe('none');
});
