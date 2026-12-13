import { describe, expect, it } from 'vitest';
import {
  accountsToImpact,
  findIncidentByName,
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

describe('findIncidentByName', () => {
  const name = '[JV-POC] Seeded customers outage';

  it('finds the incident with the exact name', () => {
    const b = { id: 'incident_b', name };
    expect(findIncidentByName(name, [{ id: 'other', name: `${name} 2` }, b])).toBe(b);
  });

  it('returns nothing when not seeded yet', () => {
    expect(findIncidentByName(name, [{ id: 'other', name: `${name} 2` }])).toBeUndefined();
  });

  it('refuses to pick between duplicates', () => {
    expect(() =>
      findIncidentByName(name, [
        { id: 'b1', name },
        { id: 'b2', name },
      ]),
    ).toThrow(/b1, b2/);
  });
});

describe('accountsToImpact', () => {
  it('returns seeded accounts not yet impacted, once each', () => {
    expect(accountsToImpact(['a1', 'a2', 'a3', 'a2'], new Set(['a1']))).toEqual(['a2', 'a3']);
  });

  it('returns nothing when every seeded account is impacted', () => {
    expect(accountsToImpact(['a1', 'a2'], new Set(['a1', 'a2', 'other']))).toEqual([]);
  });
});
