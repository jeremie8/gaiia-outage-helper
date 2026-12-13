import type { Account, IncidentContext, Subscription } from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { DataSourceError } from '../datasource/types.js';
import {
  mapAccount,
  mapIncident,
  assembleIncidentContext,
  mapSubscription,
  toIncidentSummary,
  type GaiiaAccount,
  type GaiiaIncident,
  type GaiiaSubscription,
} from './mappers.js';

const ACCOUNT_ID = 'account_pwE84wz4Mw15LPX5YE8Z3o';

function subscriptionNode(
  overrides: Partial<GaiiaSubscription> & Pick<GaiiaSubscription, 'id' | 'productVersion'>,
): GaiiaSubscription {
  return {
    status: 'ACTIVE',
    quantity: 1,
    assignedAt: '2023-08-01T14:02:59+00:00',
    activatedAt: '2023-08-01T14:02:59+00:00',
    suspendedAt: null,
    unassignedAt: null,
    customPrice: null,
    discountedPrice: null,
    customPercent: null,
    ...overrides,
  };
}

function productVersion(
  id: string,
  price: number,
  type: 'DEBIT' | 'DISCOUNT',
  name: string,
  category: { name: string; type: 'INTERNET_PLAN' | 'OTHER' },
): GaiiaSubscription['productVersion'] {
  return {
    id,
    price,
    currency: 'USD',
    paymentStrategy: 'RECURRING',
    usageType: 'LICENSED',
    percentage: null,
    percentageApplicationType: null,
    product: { name, type, numberOfRecurrences: null, productCategory: category },
  };
}

const sandboxAccount: GaiiaAccount = {
  id: ACCOUNT_ID,
  readableId: 1042,
  displayName: '[JV-POC] Jane Fiber',
  communicationPreferences: { smsMessagingEnabled: false, emailMessagingEnabled: true },
  primaryContact: {
    email: 'jane@example.com',
    mobilePhone: null,
    communicationTypeSubscriptions: ['account-updates', 'billing-payment-updates'],
  },
  billingSettings: {
    billingCycleEnabled: true,
    billingPeriodDay: 3,
    invoiceDay: 3,
    currency: 'USD',
  },
  billingSubscriptions: {
    nodes: [
      subscriptionNode({
        id: 'billing_subscription_super500',
        productVersion: productVersion('product_version_super500', 5799, 'DEBIT', 'Super 500', {
          name: 'Internet',
          type: 'INTERNET_PLAN',
        }),
      }),
      subscriptionNode({
        id: 'billing_subscription_router',
        productVersion: productVersion('product_version_router', 450, 'DEBIT', 'Router', {
          name: 'Additional Router',
          type: 'OTHER',
        }),
      }),
      subscriptionNode({
        id: 'billing_subscription_discount',
        productVersion: productVersion('product_version_discount', 1111, 'DISCOUNT', 'discount', {
          name: 'discount',
          type: 'OTHER',
        }),
      }),
    ],
    pageInfo: { hasNextPage: false, endCursor: null },
  },
};

const incidentNode: GaiiaIncident = {
  id: 'incident_3KvR4AZGWxLFctDi4sWbuK',
  readableId: 7,
  name: '[JV-POC] Fiber cut',
  status: 'RESOLVED',
  severity: 'HIGH',
  startedAt: '2026-05-12T07:00:00.000Z',
  resolvedAt: '2026-05-13T07:00:00.000Z',
  estimatedResolvedAt: null,
};

// Simulates gaiia sending a value the codegen types don't allow, like a new enum member.
function fromWire<T>(value: unknown): T {
  return z.custom<T>().parse(value);
}

describe('mapAccount and mapSubscription', () => {
  it('maps a sandbox-shaped AccountForCredit response', () => {
    expect(mapAccount(sandboxAccount)).toEqual<Account>({
      id: ACCOUNT_ID,
      readableId: 1042,
      displayName: '[JV-POC] Jane Fiber',
      billingPeriodDay: 3,
      billingCycleEnabled: true,
      communicationPreferences: { email: true, sms: false },
      primaryContact: {
        email: 'jane@example.com',
        mobilePhone: null,
        communicationTypeSubscriptions: ['account-updates', 'billing-payment-updates'],
      },
    });

    const subscriptions = sandboxAccount.billingSubscriptions.nodes.map((node) =>
      mapSubscription(node, ACCOUNT_ID),
    );
    expect(subscriptions[0]).toEqual<Subscription>({
      id: 'billing_subscription_super500',
      accountId: ACCOUNT_ID,
      status: 'ACTIVE',
      quantity: 1,
      activatedAt: '2023-08-01T14:02:59+00:00',
      suspendedAt: null,
      unassignedAt: null,
      customPriceCents: null,
      discountedPriceCents: null,
      customPercent: null,
      productVersion: {
        id: 'product_version_super500',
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
    });
    expect(
      subscriptions.map((s) => [s.product.name, s.product.type, s.productVersion.priceCents]),
    ).toEqual([
      ['Super 500', 'DEBIT', 5799],
      ['Router', 'DEBIT', 450],
      ['discount', 'DISCOUNT', 1111],
    ]);
  });

  it('flattens custom prices and percent', () => {
    const [node] = sandboxAccount.billingSubscriptions.nodes;
    if (!node) throw new Error('fixture has no subscription');
    const subscription = mapSubscription(
      {
        ...node,
        customPrice: { priceInCents: 4999, reason: 'loyalty' },
        discountedPrice: { priceInCents: 3999, reason: 'promo' },
        customPercent: { percent: 15, reason: 'staff' },
      },
      ACCOUNT_ID,
    );
    expect(subscription).toMatchObject({
      customPriceCents: 4999,
      discountedPriceCents: 3999,
      customPercent: 15,
    });
  });

  it('maps unknown enum strings to the schema fallbacks', () => {
    const [node] = sandboxAccount.billingSubscriptions.nodes;
    if (!node) throw new Error('fixture has no subscription');
    const raw = fromWire<GaiiaSubscription>({
      ...node,
      status: 'PAUSED',
      productVersion: {
        ...node.productVersion,
        currency: 'JPY',
        paymentStrategy: 'USAGE_BASED',
        product: {
          ...node.productVersion.product,
          type: 'CREDIT',
          productCategory: { name: 'Streaming', type: 'STREAMING_PLAN' },
        },
      },
    });
    const subscription = mapSubscription(raw, ACCOUNT_ID);
    expect(subscription.status).toBe('UNKNOWN');
    expect(subscription.productVersion.currency).toBe('UNKNOWN');
    expect(subscription.productVersion.paymentStrategy).toBe('UNKNOWN');
    expect(subscription.product.type).toBe('UNKNOWN');
    expect(subscription.product.categoryType).toBe('OTHER');

    const incident = mapIncident(
      fromWire<GaiiaIncident>({ ...incidentNode, status: 'MONITORING', severity: 'SEV0' }),
      [],
    );
    expect(incident.status).toBe('UNKNOWN');
    expect(incident.severity).toBe('UNKNOWN');
  });

  it('fails with the record id when a value breaks the schema', () => {
    const [node] = sandboxAccount.billingSubscriptions.nodes;
    if (!node) throw new Error('fixture has no subscription');
    expect(() => mapSubscription({ ...node, activatedAt: 'yesterday' }, ACCOUNT_ID)).toThrow(
      /subscription billing_subscription_super500: .*activatedAt/s,
    );
  });
});

describe('mapIncident', () => {
  it('maps an incident and its summary', () => {
    const incident = mapIncident(incidentNode, [ACCOUNT_ID]);
    expect(incident).toEqual({
      id: incidentNode.id,
      readableId: 7,
      name: '[JV-POC] Fiber cut',
      status: 'RESOLVED',
      severity: 'HIGH',
      startedAt: '2026-05-12T07:00:00.000Z',
      resolvedAt: '2026-05-13T07:00:00.000Z',
      estimatedResolvedAt: null,
      impactedAccountIds: [ACCOUNT_ID],
    });
    expect(toIncidentSummary(incident)).toEqual({
      id: incidentNode.id,
      readableId: 7,
      name: '[JV-POC] Fiber cut',
      status: 'RESOLVED',
      severity: 'HIGH',
      startedAt: '2026-05-12T07:00:00.000Z',
      resolvedAt: '2026-05-13T07:00:00.000Z',
      impactedAccountCount: 1,
    });
  });

  it('accepts an ongoing incident with no resolvedAt', () => {
    expect(
      mapIncident({ ...incidentNode, status: 'ONGOING', resolvedAt: null }, []).resolvedAt,
    ).toBeNull();
  });

  it('fails when resolvedAt is before startedAt', () => {
    const error = catchDataError(() =>
      mapIncident({ ...incidentNode, resolvedAt: '2026-05-11T07:00:00.000Z' }, []),
    );
    expect(error.message).toBe(`incident ${incidentNode.id}: resolvedAt is before startedAt`);
  });

  it('compares instants, not strings, across offset formats', () => {
    const incident = mapIncident(
      {
        ...incidentNode,
        startedAt: '2026-05-12T07:00:00+02:00',
        resolvedAt: '2026-05-12T06:00:00Z',
      },
      [],
    );
    expect(incident.resolvedAt).toBe('2026-05-12T06:00:00Z');
  });

  it('fails when status is RESOLVED without resolvedAt', () => {
    const error = catchDataError(() => mapIncident({ ...incidentNode, resolvedAt: null }, []));
    expect(error.message).toBe(
      `incident ${incidentNode.id}: status is RESOLVED but resolvedAt is missing`,
    );
  });
});

describe('assembleIncidentContext', () => {
  it('drops subscriptions whose account is not one of the incident accounts', () => {
    const account = mapAccount(sandboxAccount);
    const [node] = sandboxAccount.billingSubscriptions.nodes;
    if (!node) throw new Error('fixture has no subscription');
    const context: IncidentContext = {
      incident: mapIncident(incidentNode, [ACCOUNT_ID]),
      accounts: [account],
      subscriptions: [
        mapSubscription(node, ACCOUNT_ID),
        mapSubscription({ ...node, id: 'billing_subscription_stray' }, 'account_other'),
      ],
      fetchedAt: '2026-12-13T12:00:00.000Z',
    };
    expect(assembleIncidentContext(context).subscriptions.map((s) => s.id)).toEqual([
      'billing_subscription_super500',
    ]);
  });
});

function catchDataError(fn: () => unknown): DataSourceError {
  try {
    fn();
  } catch (error) {
    if (error instanceof DataSourceError) return error;
    throw error;
  }
  throw new Error('expected a DataSourceError');
}
