import type { Account, IncidentContext, IncidentSummary } from '@oca/shared';
import { describe, expect, it } from 'vitest';
import {
  largestExistingIncident,
  snapshotContext,
} from '../../../../scripts/seed/fixtures-plan.js';

const account = (
  readableId: number,
  email: string | null,
  mobilePhone: string | null,
): Account => ({
  id: `account_${readableId}`,
  readableId,
  displayName: `Jane Doe ${readableId}`,
  billingPeriodDay: 1,
  billingCycleEnabled: true,
  communicationPreferences: { email: true, sms: true },
  primaryContact: { email, mobilePhone, communicationTypeSubscriptions: ['account-updates'] },
});

const context = (accounts: Account[], resolvedAt: string | null): IncidentContext => ({
  incident: {
    id: 'incident_1',
    readableId: 1,
    name: 'Outage',
    status: resolvedAt ? 'RESOLVED' : 'ONGOING',
    severity: 'HIGH',
    startedAt: '2026-11-03T06:00:00.000Z',
    resolvedAt,
    estimatedResolvedAt: null,
    impactedAccountIds: accounts.map((a) => a.id),
  },
  accounts,
  subscriptions: [],
  fetchedAt: '2026-12-13T10:11:12.000Z',
});

describe('snapshotContext', () => {
  it('replaces emails and phones from the readable id and keeps names', () => {
    const snapshot = snapshotContext(
      context(
        [account(7, 'jane@real.com', '+1 702 555 1234'), account(12345, 'x@y.z', '7025550000')],
        null,
      ),
    );
    expect(snapshot.accounts.map((a) => [a.displayName, a.primaryContact])).toEqual([
      [
        'Jane Doe 7',
        {
          email: 'customer7@example.com',
          mobilePhone: '+15550000007',
          communicationTypeSubscriptions: ['account-updates'],
        },
      ],
      [
        'Jane Doe 12345',
        {
          email: 'customer12345@example.com',
          mobilePhone: '+15550002345',
          communicationTypeSubscriptions: ['account-updates'],
        },
      ],
    ]);
  });

  it('keeps a missing email or phone missing', () => {
    const [scrubbed] = snapshotContext(context([account(3, null, null)], null)).accounts;
    expect(scrubbed?.primaryContact).toMatchObject({ email: null, mobilePhone: null });
  });

  it('pins fetchedAt to resolvedAt, or to startedAt while ongoing', () => {
    expect(snapshotContext(context([], '2026-11-06T06:00:00.000Z')).fetchedAt).toBe(
      '2026-11-06T06:00:00.000Z',
    );
    expect(snapshotContext(context([], null)).fetchedAt).toBe('2026-11-03T06:00:00.000Z');
  });
});

describe('largestExistingIncident', () => {
  const summary = (id: string, name: string, impactedAccountCount: number): IncidentSummary => ({
    id,
    readableId: 1,
    name,
    status: 'ONGOING',
    severity: 'HIGH',
    startedAt: '2025-01-01T00:00:00.000Z',
    resolvedAt: null,
    impactedAccountCount,
  });

  it('picks the non-seeded incident with the most impacted accounts', () => {
    const picked = largestExistingIncident([
      summary('a', '[JV-POC] Seeded', 50),
      summary('b', 'Small', 2),
      summary('c', 'Large', 9),
    ]);
    expect(picked.id).toBe('c');
  });

  it('throws when only seeded incidents exist', () => {
    expect(() => largestExistingIncident([summary('a', '[JV-POC] Seeded', 5)])).toThrow(
      /No existing/,
    );
  });
});
