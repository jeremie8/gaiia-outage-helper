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

export function planIncident(seed: IncidentSeed, incidents: ExistingIncident[]): IncidentPlan {
  const matches = incidents.filter((incident) => incident.name === seed.name);
  if (matches.length > 1) {
    const ids = matches.map((incident) => incident.id).join(', ');
    throw new Error(`Found ${matches.length} incidents named "${seed.name}" (${ids}); keep one.`);
  }
  const [existing] = matches;
  if (!existing) return { action: 'create' };
  const upToDate =
    existing.status === seed.status &&
    existing.severity === seed.severity &&
    sameInstant(existing.startedAt, seed.startedAt) &&
    sameInstant(existing.resolvedAt, seed.resolvedAt);
  return { action: upToDate ? 'unchanged' : 'update', id: existing.id };
}
