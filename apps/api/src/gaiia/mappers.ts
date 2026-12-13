import {
  accountSchema,
  idSchema,
  incidentSchema,
  incidentSummarySchema,
  subscriptionSchema,
  type Account,
  type Incident,
  type IncidentContext,
  type IncidentSummary,
  type Subscription,
} from '@oca/shared';
import { z } from 'zod';
import type {
  AccountForCreditQuery,
  AccountNotesQuery,
  IncidentWithImpactedAccountsQuery,
} from './generated/graphql.js';
import { accountPageSchema, incidentHeaderSchema, subscriptionWireSchema } from './schemas.js';
import { DataSourceError } from '../datasource/types.js';

export type GaiiaIncident = Omit<IncidentWithImpactedAccountsQuery['incident'], 'impactedAccounts'>;
export type GaiiaAccount = NonNullable<AccountForCreditQuery['account']>;
export type GaiiaSubscription = GaiiaAccount['billingSubscriptions']['nodes'][number];
export type GaiiaNote = NonNullable<AccountNotesQuery['account']>['notes']['nodes'][number];

export function invalidData(record: string, problem: string): DataSourceError {
  return new DataSourceError('INVALID_DATA', `${record}: ${problem}`);
}

function parseRecord<T>(schema: z.ZodType<T>, input: unknown, record: string): T {
  const result = schema.safeParse(input);
  if (!result.success) throw invalidData(record, z.prettifyError(result.error));
  return result.data;
}

export function mapIncident(
  raw: z.infer<typeof incidentHeaderSchema>,
  impactedAccountIds: string[],
): Incident {
  const record = `incident ${raw.id}`;
  const incident = parseRecord(
    incidentSchema,
    {
      id: raw.id,
      readableId: raw.readableId,
      name: raw.name,
      status: raw.status,
      severity: raw.severity,
      startedAt: raw.startedAt,
      resolvedAt: raw.resolvedAt,
      estimatedResolvedAt: raw.estimatedResolvedAt,
      impactedAccountIds,
    },
    record,
  );
  if (incident.status === 'RESOLVED' && incident.resolvedAt === null) {
    throw invalidData(record, 'status is RESOLVED but resolvedAt is missing');
  }
  if (
    incident.resolvedAt !== null &&
    Date.parse(incident.resolvedAt) < Date.parse(incident.startedAt)
  ) {
    throw invalidData(record, 'resolvedAt is before startedAt');
  }
  return incident;
}

export function toIncidentSummary(incident: Incident): IncidentSummary {
  return parseRecord(
    incidentSummarySchema,
    { ...incident, impactedAccountCount: incident.impactedAccountIds.length },
    `incident ${incident.id}`,
  );
}

export function mapAccount(raw: z.infer<typeof accountPageSchema>): Account {
  return parseRecord(
    accountSchema,
    {
      id: raw.id,
      readableId: raw.readableId,
      displayName: raw.displayName,
      billingPeriodDay: raw.billingSettings.billingPeriodDay,
      billingCycleEnabled: raw.billingSettings.billingCycleEnabled,
      communicationPreferences: {
        email: raw.communicationPreferences.emailMessagingEnabled,
        sms: raw.communicationPreferences.smsMessagingEnabled,
      },
      primaryContact: {
        email: raw.primaryContact.email,
        mobilePhone: raw.primaryContact.mobilePhone,
        communicationTypeSubscriptions: raw.primaryContact.communicationTypeSubscriptions,
      },
    },
    `account ${raw.id}`,
  );
}

export function mapSubscription(
  raw: z.infer<typeof subscriptionWireSchema>,
  accountId: string,
): Subscription {
  const version = raw.productVersion;
  return parseRecord(
    subscriptionSchema,
    {
      id: raw.id,
      accountId,
      status: raw.status,
      quantity: raw.quantity,
      activatedAt: raw.activatedAt,
      suspendedAt: raw.suspendedAt,
      unassignedAt: raw.unassignedAt,
      customPriceCents: raw.customPrice?.priceInCents ?? null,
      discountedPriceCents: raw.discountedPrice?.priceInCents ?? null,
      customPercent: raw.customPercent?.percent ?? null,
      productVersion: {
        id: version.id,
        priceCents: version.price,
        currency: version.currency,
        paymentStrategy: version.paymentStrategy,
        usageType: version.usageType,
      },
      product: {
        name: version.product.name,
        type: version.product.type,
        categoryName: version.product.productCategory.name,
        categoryType: version.product.productCategory.type,
      },
    },
    `subscription ${raw.id}`,
  );
}

// Credits are only computed for impacted accounts, so a stray subscription is ignored, not fatal.
export function assembleIncidentContext(context: IncidentContext): IncidentContext {
  const accountIds = new Set(context.accounts.map((account) => account.id));
  return {
    ...context,
    subscriptions: context.subscriptions.filter((s) => accountIds.has(s.accountId)),
  };
}

const noteSchema = z.object({ id: idSchema, content: z.string() });

export function mapNote(raw: Pick<GaiiaNote, 'id' | 'content'>): { id: string; content: string } {
  return parseRecord(noteSchema, { id: raw.id, content: raw.content }, `note ${raw.id}`);
}
