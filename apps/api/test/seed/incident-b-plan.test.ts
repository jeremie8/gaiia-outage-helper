import { describe, expect, it } from 'vitest';
import { decideResolve, incidentBStartedAt } from '../../../../scripts/seed/incident-b-plan.js';

const HOUR = 60 * 60 * 1000;

describe('incidentBStartedAt', () => {
  const line = (assignedAt: string, activatedAt: string | null = assignedAt) => ({
    assignedAt,
    activatedAt,
  });

  it('is the earliest activatedAt minus 2h', () => {
    expect(
      incidentBStartedAt([
        line('2026-12-13T15:30:00Z'),
        line('2026-12-13T14:00:00Z', '2026-12-13T15:00:00.000Z'),
        line('2026-12-13T16:00:00+00:00'),
      ]),
    ).toBe('2026-12-13T13:00:00.000Z');
  });

  it('uses assignedAt for pending lines', () => {
    expect(
      incidentBStartedAt([line('2026-12-13T15:30:00Z'), line('2026-12-13T14:20:00Z', null)]),
    ).toBe('2026-12-13T12:20:00.000Z');
  });

  it('fails with no seeded line', () => {
    expect(() => incidentBStartedAt([])).toThrow(/No seeded subscription/);
  });
});

describe('decideResolve', () => {
  const startedAt = '2026-12-13T10:00:00.000Z';
  const start = Date.parse(startedAt);

  it('resolves an ongoing incident at exactly 4h', () => {
    expect(decideResolve({ status: 'ONGOING', startedAt }, start + 4 * HOUR)).toEqual({
      action: 'resolve',
    });
  });

  it('resolves an ongoing incident after 4h', () => {
    expect(decideResolve({ status: 'ONGOING', startedAt }, start + 30 * HOUR)).toEqual({
      action: 'resolve',
    });
  });

  it('skips with the remaining wait under 4h', () => {
    const decision = decideResolve({ status: 'ONGOING', startedAt }, start + 4 * HOUR - 90_000);
    expect(decision.action).toBe('skip');
    expect(decision.action === 'skip' && decision.reason).toMatch(/2 more minutes/);
  });

  it.each(['RESOLVED', 'POTENTIAL'] as const)('skips a %s incident', (status) => {
    const decision = decideResolve({ status, startedAt }, start + 30 * HOUR);
    expect(decision.action).toBe('skip');
    expect(decision.action === 'skip' && decision.reason).toMatch(status);
  });
});
