import type {
  IncidentSeverity,
  IncidentStatus,
} from '../../apps/api/src/gaiia/generated/graphql.js';

export interface IncidentSeed {
  name: string;
  description: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  startedAt: string;
  resolvedAt: string;
}

export interface ExistingIncident {
  id: string;
  name: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  startedAt: string;
  resolvedAt: string | null;
}

export type IncidentPlan =
  { action: 'create' } | { action: 'update'; id: string } | { action: 'unchanged'; id: string };

function sameInstant(a: string | null, b: string | null): boolean {
  if (a === null || b === null) return a === b;
  return Date.parse(a) === Date.parse(b);
}

export function findIncidentByName<T extends Pick<ExistingIncident, 'id' | 'name'>>(
  name: string,
  incidents: readonly T[],
): T | undefined {
  const matches = incidents.filter((incident) => incident.name === name);
  if (matches.length > 1) {
    const ids = matches.map((incident) => incident.id).join(', ');
    throw new Error(`Found ${matches.length} incidents named "${name}" (${ids}); keep one.`);
  }
  return matches[0];
}

export function accountsToImpact(
  accountIds: readonly string[],
  impacted: ReadonlySet<string>,
): string[] {
  return [...new Set(accountIds)].filter((id) => !impacted.has(id));
}

export function planIncident(seed: IncidentSeed, incidents: ExistingIncident[]): IncidentPlan {
  const existing = findIncidentByName(seed.name, incidents);
  if (!existing) return { action: 'create' };
  const upToDate =
    existing.status === seed.status &&
    existing.severity === seed.severity &&
    sameInstant(existing.startedAt, seed.startedAt) &&
    sameInstant(existing.resolvedAt, seed.resolvedAt);
  return { action: upToDate ? 'unchanged' : 'update', id: existing.id };
}
