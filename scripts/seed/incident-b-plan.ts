import type { ExistingIncident } from './incident-plan.js';

const HOUR_MS = 60 * 60 * 1000;
const LEAD_BEFORE_ACTIVATION_MS = 2 * HOUR_MS;
const MIN_DURATION_MS = 4 * HOUR_MS;

export interface LineStart {
  assignedAt: string;
  activatedAt: string | null;
}

// New sandbox accounts only accept PENDING lines (activatedAt null); assignedAt stands in.
export function incidentBStartedAt(lines: readonly LineStart[]): string {
  const times = lines.map((line) => Date.parse(line.activatedAt ?? line.assignedAt));
  if (!times.length) throw new Error('No seeded subscription to start incident B from');
  return new Date(Math.min(...times) - LEAD_BEFORE_ACTIVATION_MS).toISOString();
}

export type ResolveDecision = { action: 'resolve' } | { action: 'skip'; reason: string };

export function decideResolve(
  incident: Pick<ExistingIncident, 'status' | 'startedAt'>,
  now: number,
): ResolveDecision {
  if (incident.status !== 'ONGOING') {
    return { action: 'skip', reason: `incident B is ${incident.status}, not ONGOING` };
  }
  const elapsed = now - Date.parse(incident.startedAt);
  if (elapsed < MIN_DURATION_MS) {
    const left = Math.ceil((MIN_DURATION_MS - elapsed) / 60_000);
    return {
      action: 'skip',
      reason: `incident B started at ${incident.startedAt}; wait ${left} more minutes (4h minimum)`,
    };
  }
  return { action: 'resolve' };
}
