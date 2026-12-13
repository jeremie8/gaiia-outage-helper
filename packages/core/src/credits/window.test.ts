import type { Subscription } from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { affectedHours, outageWindow, serviceInterval, windowHours } from './window.js';

const ms = (iso: string) => Date.parse(iso);

describe('outageWindow', () => {
  it('ends at resolvedAt and is final when resolved', () => {
    const window = outageWindow(
      { startedAt: '2026-06-10T00:00:00Z', resolvedAt: '2026-06-13T00:00:00Z' },
      ms('2026-07-01T00:00:00Z'),
    );
    expect(window).toEqual({
      start: ms('2026-06-10T00:00:00Z'),
      end: ms('2026-06-13T00:00:00Z'),
      provisional: false,
    });
    expect(windowHours(window)).toBe(72);
  });

  it('ends at now and is provisional when unresolved', () => {
    const now = ms('2026-06-10T05:30:00Z');
    const window = outageWindow({ startedAt: '2026-06-10T00:00:00Z', resolvedAt: null }, now);
    expect(window).toEqual({ start: ms('2026-06-10T00:00:00Z'), end: now, provisional: true });
    expect(windowHours(window)).toBe(5.5);
  });

  it('never ends before it starts', () => {
    const window = outageWindow(
      { startedAt: '2026-06-10T00:00:00Z', resolvedAt: null },
      ms('2026-06-09T00:00:00Z'),
    );
    expect(windowHours(window)).toBe(0);
  });

  it('accepts offsets other than Z', () => {
    const window = outageWindow(
      { startedAt: '2026-06-10T00:00:00-04:00', resolvedAt: '2026-06-10T08:00:00Z' },
      0,
    );
    expect(windowHours(window)).toBe(4);
  });

  it('rejects an unparseable date', () => {
    expect(() => outageWindow({ startedAt: 'not a date', resolvedAt: null }, 0)).toThrow(
      RangeError,
    );
  });
});

type ServiceInput = Pick<Subscription, 'status' | 'activatedAt' | 'suspendedAt' | 'unassignedAt'>;

const active: ServiceInput = {
  status: 'ACTIVE',
  activatedAt: '2026-01-01T00:00:00Z',
  suspendedAt: null,
  unassignedAt: null,
};

const outage = outageWindow(
  { startedAt: '2026-06-10T00:00:00Z', resolvedAt: '2026-06-13T00:00:00Z' },
  0,
);

describe('serviceInterval and affectedHours', () => {
  it.each<[string, Partial<ServiceInput>, number]>([
    ['active the whole outage', {}, 72],
    ['pending (never activated)', { status: 'PENDING', activatedAt: null }, 0],
    ['activated after the outage', { activatedAt: '2026-06-14T00:00:00Z' }, 0],
    ['activated mid-outage', { activatedAt: '2026-06-11T12:00:00Z' }, 36],
    ['activated just before resolution', { activatedAt: '2026-06-12T21:00:00Z' }, 3],
    [
      'suspended before the outage',
      { status: 'SUSPENDED', suspendedAt: '2026-05-20T00:00:00Z' },
      0,
    ],
    ['suspended mid-outage', { status: 'SUSPENDED', suspendedAt: '2026-06-11T12:00:00Z' }, 36],
    [
      'suspendedAt ignored once no longer suspended',
      { status: 'ACTIVE', suspendedAt: '2026-05-20T00:00:00Z' },
      72,
    ],
    [
      'cancelled before the outage',
      { status: 'CANCELLED', unassignedAt: '2026-05-31T00:00:00Z' },
      0,
    ],
    ['cancelled mid-outage', { status: 'CANCELLED', unassignedAt: '2026-06-12T00:00:00Z' }, 48],
    [
      'earliest of unassignedAt and suspendedAt',
      {
        status: 'SUSPENDED',
        suspendedAt: '2026-06-12T00:00:00Z',
        unassignedAt: '2026-06-11T00:00:00Z',
      },
      24,
    ],
    ['cancelled with no unassignedAt stays open-ended', { status: 'CANCELLED' }, 72],
    ['suspended with no suspendedAt stays open-ended', { status: 'SUSPENDED' }, 72],
  ])('%s', (_, overrides, expected) => {
    expect(affectedHours(outage, serviceInterval({ ...active, ...overrides }))).toBe(expected);
  });

  it('reports a null start for a never-activated subscription and a null end when open', () => {
    expect(serviceInterval({ ...active, activatedAt: null })).toEqual({ start: null, end: null });
  });
});
