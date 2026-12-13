import type { GaiiaClient } from '../../apps/api/src/gaiia/client.js';
import {
  addImpactedAccounts,
  createIncident,
  fetchCandidateAccounts,
  fetchImpactedAccountIds,
  findIncidents,
} from './incident-a.js';
import { accountsToImpact, findIncidentByName } from './incident-plan.js';
import { SEED_PREFIX, type CandidateAccount } from './select-accounts.js';

const description = `${SEED_PREFIX} Test data for the Outage Credit Assistant POC. Not a real outage.`;

export function extraIncidentPlans(now: number) {
  return [
    {
      name: `${SEED_PREFIX} Short power blip — Eastgate`,
      status: 'RESOLVED' as const,
      startedAt: '2026-10-15T06:00:00.000Z',
      resolvedAt: '2026-10-15T11:00:00.000Z',
    },
    {
      name: `${SEED_PREFIX} Month-end outage — Northfield`,
      status: 'RESOLVED' as const,
      startedAt: '2026-10-30T18:00:00.000Z',
      resolvedAt: '2026-11-02T06:00:00.000Z',
    },
    {
      name: `${SEED_PREFIX} Ongoing node failure — Westbrook`,
      status: 'ONGOING' as const,
      startedAt: new Date(now - 48 * 60 * 60 * 1000).toISOString(),
      resolvedAt: null,
    },
  ].map((plan) => ({ ...plan, description, severity: 'HIGH' as const }));
}

export function selectExtraAccounts(
  accounts: CandidateAccount[],
  impacted: ReadonlySet<string>,
  startedAt: string,
) {
  const eligible = accounts.filter(
    (a) =>
      !a.displayName.startsWith(SEED_PREFIX) &&
      a.subscriptions.some(
        (s) =>
          s.status === 'ACTIVE' &&
          s.activatedAt !== null &&
          Date.parse(s.activatedAt) <= Date.parse(startedAt) &&
          ['CAD', 'USD', 'ARS', 'COP', 'BMD', 'GBP', 'EUR'].includes(s.currency) &&
          s.paymentStrategy === 'RECURRING' &&
          s.productType === 'DEBIT' &&
          s.categoryType !== 'OTHER',
      ),
  );
  eligible.sort(
    (a, b) => Number(impacted.has(b.id)) - Number(impacted.has(a.id)) || a.id.localeCompare(b.id),
  );
  const withPeriod = eligible.find((a) => a.billingPeriodDay !== null);
  if (!withPeriod) throw new Error('No eligible account with billingPeriodDay set');
  return [withPeriod, ...eligible.filter((a) => a.id !== withPeriod.id)].slice(0, 5);
}

export async function seedExtraIncidents(client: GaiiaClient, now: number) {
  const candidates = await fetchCandidateAccounts(client);
  const summaries = [];
  for (const plan of extraIncidentPlans(now)) {
    const existing = findIncidentByName(plan.name, await findIncidents(client, plan.name));
    const id = existing?.id ?? (await createIncident(client, plan));
    const impacted = await fetchImpactedAccountIds(client, id);
    const selected = selectExtraAccounts(
      candidates,
      impacted,
      existing?.startedAt ?? plan.startedAt,
    );
    if (selected.length < 5)
      throw new Error(`Only ${selected.length} eligible accounts found; need 5`);
    const addedAccounts = await addImpactedAccounts(
      client,
      id,
      accountsToImpact(
        selected.map((a) => a.id),
        impacted,
      ),
    );
    summaries.push({
      id,
      name: plan.name,
      incident: existing ? 'unchanged' : 'created',
      addedAccounts,
    });
  }
  return summaries;
}
