import type { GaiiaClient } from '../../apps/api/src/gaiia/client.js';
import type { IncidentStatus } from '../../apps/api/src/gaiia/generated/graphql.js';
import {
  addImpactedAccounts,
  createIncident,
  fetchImpactedAccountIds,
  findIncidents,
  updateIncident,
  type SeedLogger,
} from './incident-a.js';
import { decideResolve, incidentBStartedAt, type LineStart } from './incident-b-plan.js';
import { accountsToImpact, findIncidentByName } from './incident-plan.js';
import { SEED_PREFIX } from './select-accounts.js';

export const INCIDENT_B_NAME = `${SEED_PREFIX} Seeded customers outage`;
const DESCRIPTION = `${SEED_PREFIX} Test data for the Outage Credit Assistant POC. Not a real outage.`;

export interface IncidentBSummary {
  incidentId: string;
  incident: 'created' | 'unchanged';
  status: IncidentStatus;
  startedAt: string;
  addedAccounts: number;
}

async function findIncidentB(client: GaiiaClient) {
  return findIncidentByName(INCIDENT_B_NAME, await findIncidents(client, INCIDENT_B_NAME));
}

async function createIncidentB(client: GaiiaClient, lineStarts: readonly LineStart[]) {
  const fields = {
    name: INCIDENT_B_NAME,
    description: DESCRIPTION,
    status: 'ONGOING' as const,
    severity: 'HIGH' as const,
    startedAt: incidentBStartedAt(lineStarts),
  };
  return { id: await createIncident(client, fields), ...fields };
}

export async function seedIncidentB(
  client: GaiiaClient,
  log: SeedLogger,
  seeded: { accountIds: readonly string[]; lineStarts: readonly LineStart[] },
): Promise<IncidentBSummary> {
  const existing = await findIncidentB(client);
  const incident = existing ?? (await createIncidentB(client, seeded.lineStarts));
  const outcome = existing ? 'unchanged' : 'created';
  log(`Incident B ${incident.id}: ${outcome}, ${incident.status} since ${incident.startedAt}`);

  const impacted = await fetchImpactedAccountIds(client, incident.id);
  const addedAccounts = await addImpactedAccounts(
    client,
    incident.id,
    accountsToImpact(seeded.accountIds, impacted),
  );
  return {
    incidentId: incident.id,
    incident: outcome,
    status: incident.status,
    startedAt: incident.startedAt,
    addedAccounts,
  };
}

export async function resolveIncidentB(
  client: GaiiaClient,
  log: SeedLogger,
  now: number,
): Promise<void> {
  const incident = await findIncidentB(client);
  if (!incident) {
    log('Incident B not found; run `pnpm seed` first. Nothing changed.');
    return;
  }
  const decision = decideResolve(incident, now);
  if (decision.action === 'skip') {
    log(`Incident B ${incident.id} not resolved: ${decision.reason}. Nothing changed.`);
    return;
  }
  const resolvedAt = new Date(now).toISOString();
  await updateIncident(client, {
    id: incident.id,
    name: INCIDENT_B_NAME,
    description: DESCRIPTION,
    severity: incident.severity,
    startedAt: incident.startedAt,
    status: 'RESOLVED',
    resolvedAt,
  });
  log(`Incident B ${incident.id}: resolved at ${resolvedAt}`);
}
