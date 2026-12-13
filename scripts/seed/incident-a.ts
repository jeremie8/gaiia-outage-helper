import type { GaiiaClient } from '../../apps/api/src/gaiia/client.js';
import {
  AddImpactedAccountsDocument,
  CreateIncidentDocument,
  IncidentWithImpactedAccountsDocument,
  ListIncidentsDocument,
  SeedCandidateAccountsDocument,
  UpdateIncidentDocument,
  type CreateIncidentInput,
  type UpdateIncidentInput,
} from '../../apps/api/src/gaiia/generated/graphql.js';
import { MAX_PAGE_SIZE, paginate } from '../../apps/api/src/gaiia/paginate.js';
import { accountsToImpact, planIncident, type IncidentSeed } from './incident-plan.js';
import { SEED_PREFIX, selectAccounts, type CandidateAccount } from './select-accounts.js';

export const INCIDENT_A: IncidentSeed = {
  name: `${SEED_PREFIX} Fiber cut — Riverside node`,
  description: `${SEED_PREFIX} Test data for the Outage Credit Assistant POC. Not a real outage.`,
  status: 'RESOLVED',
  severity: 'HIGH',
  startedAt: '2026-11-03T06:00:00.000Z',
  resolvedAt: '2026-11-06T06:00:00.000Z',
};

const SUBSCRIPTIONS_PER_ACCOUNT = 20;
const MIN_ACCOUNTS = 8;

export type SeedLogger = (line: string) => void;

export interface IncidentASummary {
  incidentId: string;
  incident: 'created' | 'updated' | 'unchanged';
  addedAccounts: number;
  firstAccountId: string;
}

export function throwOnErrors(
  operation: string,
  errors: { code: string; message: string }[] | null,
) {
  if (errors?.length) {
    const detail = errors.map((e) => `${e.code}: ${e.message}`).join('; ');
    throw new Error(`${operation} failed: ${detail}`);
  }
}

export async function findIncidents(client: GaiiaClient, name: string) {
  return paginate(
    async ({ first, after }) =>
      (
        await client.requestUncheckedForSeed(ListIncidentsDocument, {
          first,
          after,
          filters: { name: { equals: name }, isArchived: { equals: false } },
        })
      ).incidents,
    { maxPageSize: MAX_PAGE_SIZE.default },
  );
}

export async function createIncident(client: GaiiaClient, input: CreateIncidentInput) {
  const { createIncident: result } = await client.requestUncheckedForSeed(CreateIncidentDocument, {
    input,
  });
  throwOnErrors('createIncident', result.errors);
  if (!result.incident) throw new Error('createIncident returned no incident');
  return result.incident.id;
}

export async function updateIncident(client: GaiiaClient, input: UpdateIncidentInput) {
  const { updateIncident: result } = await client.requestUncheckedForSeed(UpdateIncidentDocument, {
    input,
  });
  throwOnErrors('updateIncident', result.errors);
}

export async function addImpactedAccounts(
  client: GaiiaClient,
  incidentId: string,
  accountIds: string[],
) {
  if (!accountIds.length) return 0;
  const { addImpactedAccountsToIncident: result } = await client.requestUncheckedForSeed(
    AddImpactedAccountsDocument,
    { input: { incidentId, accountIds } },
  );
  throwOnErrors('addImpactedAccountsToIncident', result.errors);
  return result.numberOfNewlyAddedAccounts ?? accountIds.length;
}

async function upsertIncident(client: GaiiaClient, seed: IncidentSeed) {
  const plan = planIncident(seed, await findIncidents(client, seed.name));
  if (plan.action === 'unchanged') return { id: plan.id, outcome: 'unchanged' as const };
  const fields = {
    name: seed.name,
    description: seed.description,
    status: seed.status,
    severity: seed.severity,
    startedAt: seed.startedAt,
    resolvedAt: seed.resolvedAt,
  };
  if (plan.action === 'create') {
    return { id: await createIncident(client, fields), outcome: 'created' as const };
  }
  await updateIncident(client, { id: plan.id, ...fields });
  return { id: plan.id, outcome: 'updated' as const };
}

export async function fetchImpactedAccountIds(client: GaiiaClient, incidentId: string) {
  const rows = await paginate(
    async ({ first, after }) =>
      (
        await client.requestUncheckedForSeed(IncidentWithImpactedAccountsDocument, {
          id: incidentId,
          first,
          after,
        })
      ).incident.impactedAccounts,
    { maxPageSize: MAX_PAGE_SIZE.default },
  );
  return new Set(rows.map((row) => row.account.id));
}

export async function fetchCandidateAccounts(client: GaiiaClient): Promise<CandidateAccount[]> {
  const nodes = await paginate(
    async ({ first, after }) =>
      (
        await client.requestUncheckedForSeed(SeedCandidateAccountsDocument, {
          first,
          after,
          subscriptionsFirst: SUBSCRIPTIONS_PER_ACCOUNT,
        })
      ).accounts,
    { maxPageSize: MAX_PAGE_SIZE.default },
  );
  return nodes.map((node) => {
    if (node.billingSubscriptions.pageInfo.hasNextPage) {
      throw new Error(`Account ${node.id} has over ${SUBSCRIPTIONS_PER_ACCOUNT} subscriptions`);
    }
    return {
      id: node.id,
      readableId: node.readableId,
      displayName: node.displayName,
      smsEnabled: node.communicationPreferences.smsMessagingEnabled,
      emailEnabled: node.communicationPreferences.emailMessagingEnabled,
      billingPeriodDay: node.billingSettings.billingPeriodDay,
      subscriptions: node.billingSubscriptions.nodes.map(
        ({ status, activatedAt, productVersion }) => ({
          status,
          activatedAt,
          currency: productVersion.currency,
          paymentStrategy: productVersion.paymentStrategy,
          productName: productVersion.product.name,
          productType: productVersion.product.type,
          categoryType: productVersion.product.productCategory.type,
        }),
      ),
    };
  });
}

export async function seedIncidentA(
  client: GaiiaClient,
  log: SeedLogger,
): Promise<IncidentASummary> {
  const incident = await upsertIncident(client, INCIDENT_A);
  log(`Incident A ${incident.id}: ${incident.outcome}`);

  const impacted = await fetchImpactedAccountIds(client, incident.id);
  const { selected, missing } = selectAccounts(await fetchCandidateAccounts(client), impacted);
  for (const { account, pickedFor, traits } of selected) {
    const state = impacted.has(account.id) ? 'already impacted' : 'to add';
    log(`  #${account.readableId} ${account.displayName} (${account.id}), ${state}`);
    const others = traits.filter((trait) => trait !== pickedFor);
    log(`    picked for: ${pickedFor}${others.length ? `; also: ${others.join(', ')}` : ''}`);
  }
  if (missing.length) throw new Error(`No account found for: ${missing.join(', ')}`);
  const [first] = selected;
  if (!first || selected.length < MIN_ACCOUNTS) {
    throw new Error(`Only ${selected.length} accounts selected; need ${MIN_ACCOUNTS}`);
  }

  const addedAccounts = await addImpactedAccounts(
    client,
    incident.id,
    accountsToImpact(
      selected.map((s) => s.account.id),
      impacted,
    ),
  );
  return {
    incidentId: incident.id,
    incident: incident.outcome,
    addedAccounts,
    firstAccountId: first.account.id,
  };
}
