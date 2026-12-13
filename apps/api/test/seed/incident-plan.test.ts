import { describe, expect, it } from 'vitest';
import {
  planIncident,
  type ExistingIncident,
  type IncidentSeed,
} from '../../../../scripts/seed/incident-plan.js';

const seed: IncidentSeed = {
  name: '[JV-POC] Fiber cut',
  description: 'test data',
  status: 'RESOLVED',
  severity: 'HIGH',
  startedAt: '2026-11-03T06:00:00.000Z',
  resolvedAt: '2026-11-06T06:00:00.000Z',
};

const existing = (overrides: Partial<ExistingIncident> = {}): ExistingIncident => ({
  id: 'incident_a',
  name: seed.name,
  status: 'RESOLVED',
  severity: 'HIGH',
  startedAt: seed.startedAt,
  resolvedAt: seed.resolvedAt,
  ...overrides,
});

describe('planIncident', () => {
  it('creates when no incident has the exact name', () => {
    expect(planIncident(seed, [])).toEqual({ action: 'create' });
    expect(planIncident(seed, [existing({ name: '[JV-POC] Fiber cut 2' })])).toEqual({
      action: 'create',
    });
  });

  it('leaves a matching incident unchanged, even with another ISO format', () => {
    expect(
      planIncident(seed, [
        existing({ startedAt: '2026-11-03T06:00:00+00:00', resolvedAt: '2026-11-06T06:00:00Z' }),
      ]),
    ).toEqual({ action: 'unchanged', id: 'incident_a' });
  });

  it.each([
    ['startedAt', { startedAt: '2026-11-03T07:00:00.000Z' }],
    ['resolvedAt', { resolvedAt: '2026-11-07T06:00:00.000Z' }],
    ['missing resolvedAt', { resolvedAt: null }],
    ['status', { status: 'ONGOING' as const }],
    ['severity', { severity: 'LOW' as const }],
  ])('updates when %s differs', (_, overrides) => {
    expect(planIncident(seed, [existing(overrides)])).toEqual({
      action: 'update',
      id: 'incident_a',
    });
  });

  it('refuses to pick between duplicates', () => {
    expect(() => planIncident(seed, [existing(), existing({ id: 'incident_b' })])).toThrow(
      /Found 2 incidents/,
    );
  });
});
