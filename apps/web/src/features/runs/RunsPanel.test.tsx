import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { computeCredits } from '@oca/core';
import { DEFAULT_POLICY, type CreditRun, type IncidentContextResponse } from '@oca/shared';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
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
function show(priorRuns: CreditRun[], mode: 'history' | 'changes' = 'history') {
  const value = { ...context, priorRuns };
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
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('renders nothing without runs', () => {
  expect(show([]).container.innerHTML).toBe('');
});
it('shows the old and new window', () => {
  show([run], 'changes');
  expect(screen.getByText(/End: 2026-01-02T00:00:00Z → 2026-01-03T00:00:00Z/)).toBeDefined();
});
it('opens a past run', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json(run))),
  );
  show([run]);
  fireEvent.click(screen.getByText('History (1)'));
  fireEvent.click(screen.getByRole('button', { name: 'View run' }));
  expect(await screen.findByText('Run 1 details')).toBeDefined();
  expect(screen.getByText('Total: $1.00 USD')).toBeDefined();
  expect(screen.getByText(/a \/ s \(excluded\)/)).toBeDefined();
});
