import type { Account, IncidentContext, IncidentSummary } from '../../packages/shared/src/index.js';
import { SEED_PREFIX } from './select-accounts.js';

export const SYNTHETIC_INCIDENT_ID = 'synthetic-edge-cases';

function scrubAccount(account: Account): Account {
  const n = String(account.readableId);
  const { email, mobilePhone } = account.primaryContact;
  return {
    ...account,
    primaryContact: {
      ...account.primaryContact,
      email: email && `customer${n}@example.com`,
      mobilePhone: mobilePhone && `+1555000${n.slice(-4).padStart(4, '0')}`,
    },
  };
}

// fetchedAt is pinned to the incident so a re-run with unchanged data rewrites identical files.
export function snapshotContext(context: IncidentContext): IncidentContext {
  return {
    ...context,
    accounts: context.accounts.map(scrubAccount),
    fetchedAt: context.incident.resolvedAt ?? context.incident.startedAt,
  };
}

export function largestExistingIncident(incidents: readonly IncidentSummary[]): IncidentSummary {
  const existing = incidents
    .filter((incident) => !incident.name.startsWith(SEED_PREFIX))
    .sort((a, b) => b.impactedAccountCount - a.impactedAccountCount || a.id.localeCompare(b.id));
  const [largest] = existing;
  if (!largest) throw new Error('No existing (non-seeded) incident found in the sandbox');
  return largest;
}
