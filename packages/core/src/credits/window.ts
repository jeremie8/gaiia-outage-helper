import type { Incident, Subscription } from '@oca/shared';
import { HOUR_MS, parseIso } from './time.js';

export interface OutageWindow {
  start: number;
  end: number;
  provisional: boolean;
}

export interface ServiceInterval {
  /** null: never activated, so never in service. */
  start: number | null;
  /** null: still in service. */
  end: number | null;
}

export function outageWindow(
  incident: Pick<Incident, 'startedAt' | 'resolvedAt'>,
  now: number,
): OutageWindow {
  const start = parseIso(incident.startedAt);
  const end = incident.resolvedAt === null ? now : parseIso(incident.resolvedAt);
  return { start, end: Math.max(start, end), provisional: incident.resolvedAt === null };
}

export function serviceInterval(
  subscription: Pick<Subscription, 'status' | 'activatedAt' | 'suspendedAt' | 'unassignedAt'>,
): ServiceInterval {
  const ends = [
    subscription.unassignedAt,
    subscription.status === 'SUSPENDED' ? subscription.suspendedAt : null,
  ]
    .filter((value) => value !== null)
    .map(parseIso);
  return {
    start: subscription.activatedAt === null ? null : parseIso(subscription.activatedAt),
    end: ends.length === 0 ? null : Math.min(...ends),
  };
}

export function windowHours(window: OutageWindow): number {
  return (window.end - window.start) / HOUR_MS;
}

export function affectedHours(window: OutageWindow, service: ServiceInterval): number {
  if (service.start === null) return 0;
  const start = Math.max(window.start, service.start);
  const end = Math.min(window.end, service.end ?? Infinity);
  return Math.max(0, end - start) / HOUR_MS;
}
