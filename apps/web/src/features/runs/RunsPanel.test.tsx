import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { computeCredits } from '@oca/core';
import { DEFAULT_POLICY, type CreditRun, type IncidentContextResponse } from '@oca/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { RunsPanel } from './RunsPanel.js';

const run: CreditRun = {
  id: 'run-1',
  incidentId: 'i',
  runNumber: 1,
  approvedAt: '2026-01-03T00:00:00Z',
  incidentSnapshot: {
    name: 'Outage',
    startedAt: '2026-01-01T00:00:00Z',
    resolvedAt: '2026-01-02T00:00:00Z',
    impactedAccountIds: [],
  },
  policy: DEFAULT_POLICY,
  lines: [
    {
      accountId: 'a',
      subscriptionId: 's',
      creditCents: 100,
      currency: 'USD',
      explanation: 'calculated',
    },
  ],
  excludedAccountIds: ['a'],
  totals: { USD: 100 },
};
const context: IncidentContextResponse = {
  incident: {
    id: 'i',
    readableId: 1,
    name: 'Outage',
    status: 'RESOLVED',
    severity: 'HIGH',
    startedAt: '2026-01-01T00:00:00Z',
    resolvedAt: '2026-01-03T00:00:00Z',
    estimatedResolvedAt: null,
    impactedAccountIds: [],
  },
  accounts: [],
  subscriptions: [],
  fetchedAt: '2026-01-03T00:00:00Z',
  warnings: [],
  priorRuns: [],
};
function show(
  priorRuns: CreditRun[],
  mode: 'history' | 'changes' = 'history',
  overrides: Partial<IncidentContextResponse> = {},
) {
  const value = { ...context, ...overrides, priorRuns };
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <RunsPanel
        mode={mode}
        context={value}
        result={computeCredits(value, DEFAULT_POLICY, Date.now())}
      />
    </QueryClientProvider>,
  );
}
afterEach(cleanup);
it('renders nothing without runs', () => {
  expect(show([]).container.innerHTML).toBe('');
});
it('shows the old and new window', () => {
  show([run], 'changes');
  expect(screen.getByText(/End: 2026-01-02T00:00:00Z → 2026-01-03T00:00:00Z/)).toBeDefined();
});
it('opens a past run with readable accounts, policy and lines', () => {
  const ids = ['a', 'b', 'c', 'd', 'e', 'f'];
  const accounts = ids.map((id, i) => ({
    id,
    readableId: 100 + i,
    displayName: `Customer ${id.toUpperCase()}`,
    billingPeriodDay: null,
    billingCycleEnabled: false,
    communicationPreferences: { email: true, sms: false },
    primaryContact: { email: null, mobilePhone: null, communicationTypeSubscriptions: [] },
  }));
  show(
    [
      {
        ...run,
        incidentSnapshot: { ...run.incidentSnapshot, impactedAccountIds: [...ids, 'gone'] },
      },
    ],
    'history',
    { accounts },
  );
  fireEvent.click(screen.getByText('History (1)'));
  expect(screen.getByText(/Jan 3, 2026, 00:00 UTC/)).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'View run' }));
  expect(screen.getByText(/Customer A \(#100\), Customer B \(#101\)/)).toBeDefined();
  expect(screen.queryByText(/Customer E/)).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: '+3 others' }));
  expect(screen.getByText(/Customer F \(#105\), gone/)).toBeDefined();
  expect(screen.getByText('Minimum affected time')).toBeDefined();
  expect(screen.getByText('4 hours')).toBeDefined();
  expect(screen.getByText('Customer A (#100) (excluded)')).toBeDefined();
  expect(screen.getByText('s')).toBeDefined();
  expect(screen.getByText('Total: $1.00 USD')).toBeDefined();
});
