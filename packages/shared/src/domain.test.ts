import { describe, expect, it } from 'vitest';
import type { z } from 'zod';
import {
  accountSchema,
  currencySchema,
  incidentSeveritySchema,
  incidentStatusSchema,
  paymentStrategySchema,
  productCategoryTypeSchema,
  productTypeSchema,
  subscriptionStatusSchema,
  usageTypeSchema,
  incidentContextSchema,
  incidentSchema,
  subscriptionSchema,
  type Account,
  type Incident,
  type Subscription,
} from './index.js';

const incident: Incident = {
  id: 'inc_1',
  readableId: 12,
  name: '[JV-POC] Fiber cut',
  status: 'RESOLVED',
  severity: 'HIGH',
  startedAt: '2026-06-10T00:00:00.000Z',
  resolvedAt: '2026-06-13T00:00:00.000Z',
  estimatedResolvedAt: null,
  impactedAccountIds: ['acc_1'],
};

const account: Account = {
  id: 'acc_1',
  readableId: 101,
  displayName: '[JV-POC] Jane Doe',
  billingPeriodDay: 1,
  billingCycleEnabled: true,
  communicationPreferences: { email: true, sms: false },
  primaryContact: {
    email: 'jane@example.com',
    mobilePhone: null,
    communicationTypeSubscriptions: ['account-updates'],
  },
};

const subscription: Subscription = {
  id: 'sub_1',
  accountId: 'acc_1',
  status: 'ACTIVE',
  quantity: 1,
  activatedAt: '2023-08-01T14:02:59+00:00',
  suspendedAt: null,
  unassignedAt: null,
  customPriceCents: null,
  discountedPriceCents: null,
  customPercent: null,
  productVersion: {
    id: 'pv_1',
    priceCents: 5799,
    currency: 'USD',
    paymentStrategy: 'RECURRING',
    usageType: 'LICENSED',
  },
  product: {
    name: 'Super 500',
    type: 'DEBIT',
    categoryName: 'Internet',
    categoryType: 'INTERNET_PLAN',
  },
};

function firstIssuePath(schema: z.ZodType, input: unknown): PropertyKey[] | undefined {
  const result = schema.safeParse(input);
  return result.success ? undefined : result.error.issues[0]?.path;
}

describe('incidentSchema', () => {
  it('accepts a valid incident', () => {
    expect(incidentSchema.parse(incident)).toEqual(incident);
  });

  it('rejects a non-ISO start time at its path', () => {
    expect(firstIssuePath(incidentSchema, { ...incident, startedAt: 'June 10' })).toEqual([
      'startedAt',
    ]);
  });

  it('rejects a non-string status at its path', () => {
    expect(firstIssuePath(incidentSchema, { ...incident, status: 3 })).toEqual(['status']);
  });
});

describe('accountSchema', () => {
  it('accepts a valid account', () => {
    expect(accountSchema.parse(account)).toEqual(account);
  });

  it('accepts an account without a billing period day', () => {
    expect(accountSchema.parse({ ...account, billingPeriodDay: null }).billingPeriodDay).toBeNull();
  });

  it('rejects a missing nested contact field at its path', () => {
    const contact: Record<string, unknown> = { ...account.primaryContact };
    delete contact.mobilePhone;
    expect(firstIssuePath(accountSchema, { ...account, primaryContact: contact })).toEqual([
      'primaryContact',
      'mobilePhone',
    ]);
  });

  it('parses an omitted contact email to null', () => {
    const contact: Record<string, unknown> = { ...account.primaryContact };
    delete contact.email;
    expect(
      accountSchema.parse({ ...account, primaryContact: contact }).primaryContact.email,
    ).toBeNull();
  });

  it('trims a contact email', () => {
    const input = { ...account, primaryContact: { ...account.primaryContact, email: ' a@b.co ' } };
    expect(accountSchema.parse(input).primaryContact.email).toBe('a@b.co');
  });

  it.each([null, '', '   '])('parses a missing contact email (%o) to null', (email) => {
    const input = { ...account, primaryContact: { ...account.primaryContact, email } };
    expect(accountSchema.parse(input).primaryContact.email).toBeNull();
  });

  it('rejects a non-string contact email at its path', () => {
    const input = { ...account, primaryContact: { ...account.primaryContact, email: 42 } };
    expect(firstIssuePath(accountSchema, input)).toEqual(['primaryContact', 'email']);
  });

  it('rejects a billing period day outside 1-31', () => {
    expect(firstIssuePath(accountSchema, { ...account, billingPeriodDay: 32 })).toEqual([
      'billingPeriodDay',
    ]);
  });
});

describe('subscriptionSchema', () => {
  it('accepts a valid subscription', () => {
    expect(subscriptionSchema.parse(subscription)).toEqual(subscription);
  });

  it('accepts a subscription without a usage type', () => {
    const input = {
      ...subscription,
      productVersion: { ...subscription.productVersion, usageType: null },
    };
    expect(subscriptionSchema.parse(input).productVersion.usageType).toBeNull();
  });

  it('rejects a non-ISO activation time at its path', () => {
    expect(
      firstIssuePath(subscriptionSchema, { ...subscription, activatedAt: 'yesterday' }),
    ).toEqual(['activatedAt']);
  });

  it('rejects fractional cents at its path', () => {
    const input = {
      ...subscription,
      productVersion: { ...subscription.productVersion, priceCents: 57.99 },
    };
    expect(firstIssuePath(subscriptionSchema, input)).toEqual(['productVersion', 'priceCents']);
  });

  it('rejects a null currency at its path', () => {
    const input = {
      ...subscription,
      productVersion: { ...subscription.productVersion, currency: null },
    };
    expect(firstIssuePath(subscriptionSchema, input)).toEqual(['productVersion', 'currency']);
  });

  it('rejects a negative quantity', () => {
    expect(firstIssuePath(subscriptionSchema, { ...subscription, quantity: -1 })).toEqual([
      'quantity',
    ]);
  });
});

describe('incidentContextSchema', () => {
  const context = {
    incident,
    accounts: [account],
    subscriptions: [subscription],
    fetchedAt: '2026-06-14T09:30:00.000Z',
  };

  it('accepts a valid context', () => {
    expect(incidentContextSchema.parse(context)).toEqual(context);
  });

  it('reports the index of a bad subscription', () => {
    const input = {
      ...context,
      subscriptions: [subscription, { ...subscription, status: 7 }],
    };
    expect(firstIssuePath(incidentContextSchema, input)).toEqual(['subscriptions', 1, 'status']);
  });

  it('parses a context carrying unknown gaiia enum values', () => {
    const input = {
      ...context,
      incident: { ...incident, severity: 'BLOCKER' },
      subscriptions: [
        {
          ...subscription,
          productVersion: { ...subscription.productVersion, currency: 'JPY' },
          product: { ...subscription.product, categoryType: 'SECURITY_PLAN' },
        },
      ],
    };
    const parsed = incidentContextSchema.parse(input);
    expect(parsed.incident.severity).toBe('UNKNOWN');
    expect(parsed.subscriptions[0]?.productVersion.currency).toBe('UNKNOWN');
    expect(parsed.subscriptions[0]?.product.categoryType).toBe('OTHER');
  });
});

describe('gaiia enum schemas', () => {
  const cases = [
    { name: 'currency', schema: currencySchema, known: 'USD', fallback: 'UNKNOWN' },
    {
      name: 'incident status',
      schema: incidentStatusSchema,
      known: 'RESOLVED',
      fallback: 'UNKNOWN',
    },
    {
      name: 'incident severity',
      schema: incidentSeveritySchema,
      known: 'HIGH',
      fallback: 'UNKNOWN',
    },
    {
      name: 'subscription status',
      schema: subscriptionStatusSchema,
      known: 'ACTIVE',
      fallback: 'UNKNOWN',
    },
    {
      name: 'payment strategy',
      schema: paymentStrategySchema,
      known: 'RECURRING',
      fallback: 'UNKNOWN',
    },
    { name: 'usage type', schema: usageTypeSchema, known: 'LICENSED', fallback: 'UNKNOWN' },
    { name: 'product type', schema: productTypeSchema, known: 'DEBIT', fallback: 'UNKNOWN' },
    {
      name: 'product category type',
      schema: productCategoryTypeSchema,
      known: 'INTERNET_PLAN',
      fallback: 'OTHER',
    },
  ];

  it.each(cases)('$name keeps a known value', ({ schema, known }) => {
    expect(schema.parse(known)).toBe(known);
  });

  it.each(cases)('$name maps an unknown string to $fallback', ({ schema, fallback }) => {
    expect(schema.parse('SOMETHING_NEW')).toBe(fallback);
  });

  it.each(cases)('$name rejects non-string input', ({ schema }) => {
    expect(schema.safeParse(1).success).toBe(false);
    expect(schema.safeParse(null).success).toBe(false);
    expect(schema.safeParse(undefined).success).toBe(false);
  });
});
