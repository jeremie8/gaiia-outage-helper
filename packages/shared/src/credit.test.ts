import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  accountCreditSchema,
  creditLineSchema,
  creditResultSchema,
  DEFAULT_POLICY,
  explanationStepSchema,
  totalsByCurrencySchema,
  type CreditLine,
  type CreditResult,
  type ExplanationStep,
} from './index.js';

function firstIssuePath(schema: z.ZodType, input: unknown): PropertyKey[] | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.path;
}

const steps: ExplanationStep[] = [
  {
    kind: 'price',
    source: 'listPrice',
    unitPriceCents: 5799,
    quantity: 1,
    monthlyPriceCents: 5799,
  },
  {
    kind: 'outageWindow',
    startedAt: '2026-06-10T00:00:00.000Z',
    endedAt: '2026-06-13T00:00:00.000Z',
    hours: 72,
    provisional: false,
  },
  {
    kind: 'serviceOverlap',
    serviceStartAt: '2023-08-01T14:02:59+00:00',
    serviceEndAt: null,
    affectedHours: 72,
    wholeWindow: true,
  },
  { kind: 'rounding', affectedHours: 72, creditedDays: 3, roundedUp: false },
  {
    kind: 'billingPeriod',
    periodStart: '2026-06-01T00:00:00.000Z',
    periodEnd: '2026-07-01T00:00:00.000Z',
    periodDays: 30,
    source: 'billingPeriodDay',
  },
  {
    kind: 'proration',
    monthlyPriceCents: 5799,
    creditedDays: 3,
    periodDays: 30,
    rawCents: 579.9,
    roundedCents: 580,
  },
  { kind: 'cap', uncappedCents: 8699, capCents: 5799 },
  { kind: 'notCredited', reason: 'categoryNotCreditable', rejectedValue: 'OTHER' },
  { kind: 'notCredited', reason: 'underMinimum', minimumHours: 4 },
];

const line: CreditLine = {
  subscriptionId: 'sub_1',
  accountId: 'acc_1',
  productName: 'Super 500',
  currency: 'USD',
  monthlyPriceCents: 5799,
  affectedHours: 72,
  creditedDays: 3,
  periodDays: 30,
  creditCents: 580,
  credited: true,
  reason: null,
  steps: steps.slice(0, 6),
  warnings: [],
};

const result: CreditResult = {
  incidentId: 'inc_1',
  policy: DEFAULT_POLICY,
  accounts: [{ accountId: 'acc_1', lines: [line], totalsByCurrency: { USD: 580 } }],
  totalsByCurrency: { USD: 580 },
  computedForWindow: {
    startedAt: '2026-06-10T00:00:00.000Z',
    endedAt: '2026-06-13T00:00:00.000Z',
    provisional: false,
  },
};

describe('explanationStepSchema', () => {
  it.each(steps)('accepts a $kind step', (step) => {
    expect(explanationStepSchema.parse(step)).toEqual(step);
  });

  it('rejects an unknown kind at its path', () => {
    expect(firstIssuePath(explanationStepSchema, { kind: 'magic' })).toEqual(['kind']);
  });

  it('rejects an unknown not-credited reason at its path', () => {
    expect(
      firstIssuePath(explanationStepSchema, { kind: 'notCredited', reason: 'tooExpensive' }),
    ).toEqual(['reason']);
  });

  it.each(['unknownStatus', 'unknownCurrency'])('accepts the %s reason', (reason) => {
    expect(explanationStepSchema.safeParse({ kind: 'notCredited', reason }).success).toBe(true);
  });
});

describe('creditLineSchema', () => {
  it('accepts a credited line', () => {
    expect(creditLineSchema.parse(line)).toEqual(line);
  });

  it('accepts a not-credited line with E1 fields and a warning', () => {
    const input = {
      ...line,
      creditCents: 0,
      credited: false,
      reason: 'notInService',
      warnings: ['customPercentIgnored'],
      previouslyCreditedCents: 580,
      deltaCents: 0,
    };
    expect(creditLineSchema.parse(input)).toEqual(input);
  });

  it.each([
    { credited: true, reason: 'underMinimum' },
    { credited: false, reason: null },
    { credited: false, reason: 'notInService', creditCents: 1 },
  ])('rejects an inconsistent line: %o', (fields) => {
    expect(firstIssuePath(creditLineSchema, { ...line, ...fields })).toEqual(['reason']);
  });

  it('rejects a credited line in an unknown currency at its path', () => {
    expect(firstIssuePath(creditLineSchema, { ...line, currency: 'UNKNOWN' })).toEqual([
      'currency',
    ]);
  });

  it('reports the index of a bad step', () => {
    const input = { ...line, steps: [steps[0], { ...steps[1], hours: -1 }] };
    expect(firstIssuePath(creditLineSchema, input)).toEqual(['steps', 1, 'hours']);
  });

  it('rejects fractional cents at its path', () => {
    expect(firstIssuePath(creditLineSchema, { ...line, creditCents: 579.9 })).toEqual([
      'creditCents',
    ]);
  });
});

describe('accountCreditSchema', () => {
  it('accepts lines in several currencies, including an uncredited UNKNOWN one', () => {
    const input = {
      accountId: 'acc_1',
      lines: [
        line,
        { ...line, subscriptionId: 'sub_2', currency: 'CAD', creditCents: 400 },
        {
          ...line,
          subscriptionId: 'sub_3',
          currency: 'UNKNOWN',
          creditCents: 0,
          credited: false,
          reason: 'unknownCurrency',
        },
      ],
      totalsByCurrency: { USD: 580, CAD: 400 },
    };
    expect(accountCreditSchema.parse(input)).toEqual(input);
  });

  it('rejects an UNKNOWN total at its path', () => {
    const input = { ...result.accounts[0], totalsByCurrency: { UNKNOWN: 0 } };
    expect(firstIssuePath(accountCreditSchema, input)).toEqual(['totalsByCurrency']);
  });

  it('rejects a bad nested line at its path', () => {
    const input = { ...result.accounts[0], lines: [{ ...line, currency: 'XYZ' }] };
    expect(firstIssuePath(accountCreditSchema, input)).toEqual(['lines', 0, 'currency']);
  });
});

describe('creditResultSchema', () => {
  it('accepts a valid result', () => {
    expect(creditResultSchema.parse(result)).toEqual(result);
  });

  it('rejects an invalid policy at its path', () => {
    const input = { ...result, policy: { ...DEFAULT_POLICY, roundUpToWholeDays: 'yes' } };
    expect(firstIssuePath(creditResultSchema, input)).toEqual(['policy', 'roundUpToWholeDays']);
  });

  it('rejects a missing window end at its path', () => {
    const input = { ...result, computedForWindow: { startedAt: '2026-06-10T00:00:00.000Z' } };
    expect(firstIssuePath(creditResultSchema, input)).toEqual(['computedForWindow', 'endedAt']);
  });
});

describe('totalsByCurrencySchema', () => {
  it('accepts a subset of currencies', () => {
    expect(totalsByCurrencySchema.parse({ USD: 580, CAD: 0 })).toEqual({ USD: 580, CAD: 0 });
  });

  it('rejects a negative total at its currency', () => {
    expect(firstIssuePath(totalsByCurrencySchema, { USD: -1 })).toEqual(['USD']);
  });

  it.each(['XYZ', 'UNKNOWN'])('rejects the %s currency key', (key) => {
    expect(totalsByCurrencySchema.safeParse({ [key]: 1 }).success).toBe(false);
  });
});

it('defaults warnings and drops unknown values', () => {
  expect(creditLineSchema.parse({ ...line, warnings: undefined }).warnings).toEqual([]);
  expect(
    creditLineSchema.parse({ ...line, warnings: ['missingEndDate', 'futureWarning'] }).warnings,
  ).toEqual(['missingEndDate']);
});
