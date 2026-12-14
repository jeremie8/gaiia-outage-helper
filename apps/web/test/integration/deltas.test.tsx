// @vitest-environment jsdom
import { renderHook, cleanup, act } from '@testing-library/react';
import { DEFAULT_POLICY, incidentContextSchema, type CreditRun } from '@oca/shared';
import { computeCredits } from '@oca/core';
import { afterEach, expect, it } from 'vitest';
import { useReviewState } from '../../src/features/review/useReviewState.js';

it('drafts notices for the amount still owed after a prior run', () => {
  const context = incidentContextSchema.parse({
    incident: {
      id: 'i',
      readableId: 1,
      name: 'Outage',
      status: 'RESOLVED',
      severity: 'HIGH',
      startedAt: '2026-06-10T00:00:00Z',
      resolvedAt: '2026-06-12T00:00:00Z',
      estimatedResolvedAt: null,
      impactedAccountIds: ['a'],
    },
    accounts: [
      {
        id: 'a',
        readableId: 1,
        displayName: 'Customer',
        billingPeriodDay: 1,
        billingCycleEnabled: true,
        communicationPreferences: { email: true, sms: false },
        primaryContact: {
          email: 'test@example.com',
          mobilePhone: null,
          communicationTypeSubscriptions: [],
        },
      },
    ],
    subscriptions: [
      {
        id: 's',
        accountId: 'a',
        status: 'ACTIVE',
        quantity: 1,
        activatedAt: '2026-01-01T00:00:00Z',
        suspendedAt: null,
        unassignedAt: null,
        customPriceCents: null,
        discountedPriceCents: null,
        customPercent: null,
        productVersion: {
          id: 'p',
          priceCents: 3000,
          currency: 'USD',
          paymentStrategy: 'RECURRING',
          usageType: null,
        },
        product: {
          name: 'Internet',
          type: 'DEBIT',
          categoryName: 'Internet',
          categoryType: 'INTERNET_PLAN',
        },
      },
    ],
    fetchedAt: '2026-06-12T00:00:00Z',
  });
  const now = Date.parse('2026-06-12T00:00:00Z');
  const full = computeCredits(context, DEFAULT_POLICY, now);
  expect(full.accounts[0]?.lines[0]?.creditCents).toBe(200);
  const priorRuns = [
    {
      id: 'r',
      incidentId: 'i',
      runNumber: 1,
      approvedAt: '2026-06-11T00:00:00Z',
      incidentSnapshot: {
        name: 'Outage',
        startedAt: '2026-06-10T00:00:00Z',
        resolvedAt: '2026-06-11T00:00:00Z',
        impactedAccountIds: ['a'],
      },
      policy: DEFAULT_POLICY,
      totals: { USD: 100 },
      excludedAccountIds: [],
      lines: [
        { accountId: 'a', subscriptionId: 's', creditCents: 100, currency: 'USD', explanation: '' },
      ],
    },
  ] satisfies CreditRun[];
  const reviewContext = { ...context, priorRuns };
  const { result, rerender } = renderHook(
    ({ policy, time, current }) => useReviewState(current, policy, time),
    { initialProps: { policy: DEFAULT_POLICY, time: now, current: reviewContext } },
  );
  expect(result.current.result.accounts[0]?.lines[0]?.deltaCents).toBe(100);
  expect(result.current.notices[0]?.body).toContain('$1.00');
  const notice = result.current.notices[0];
  if (!notice || notice.channel !== 'email') throw new Error('Expected email');
  act(() => result.current.setOverrides({ a: { ...notice, body: 'Edited $1.00' } }));
  expect(result.current.notices[0]?.body).toBe('Edited $1.00');
  rerender({ policy: DEFAULT_POLICY, time: now + 60_000, current: reviewContext });
  expect(result.current.notices[0]?.body).toBe('Edited $1.00');
  const changed = {
    ...reviewContext,
    incident: { ...reviewContext.incident, resolvedAt: '2026-06-11T23:00:00Z' },
  };
  rerender({ policy: DEFAULT_POLICY, time: now, current: changed });
  expect(result.current.result.accounts[0]?.lines[0]?.deltaCents).toBe(100);
  expect(result.current.notices[0]?.body).not.toBe('Edited $1.00');
  rerender({ policy: DEFAULT_POLICY, time: now, current: reviewContext });
  expect(result.current.notices[0]?.body).not.toBe('Edited $1.00');
  rerender({
    policy: { ...DEFAULT_POLICY, minimumOutageHours: 100 },
    time: now,
    current: reviewContext,
  });
  expect(result.current.notices).toHaveLength(0);
});
afterEach(cleanup);
