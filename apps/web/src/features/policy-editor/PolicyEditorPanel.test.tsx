import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DEFAULT_POLICY, approveRequestSchema, incidentContextSchema } from '@oca/shared';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ApproveButton } from '../approval/ApproveButton.js';
import { ReviewTable } from '../review/ReviewTable.js';
import { useReviewState } from '../review/useReviewState.js';
import { PolicyEditorPanel } from './PolicyEditorPanel.js';

const context = incidentContextSchema.parse({
  incident: {
    id: 'i',
    readableId: 1,
    name: 'Outage',
    status: 'RESOLVED',
    severity: 'HIGH',
    startedAt: '2026-06-10T00:00:00Z',
    resolvedAt: '2026-06-11T00:00:00Z',
    estimatedResolvedAt: null,
    impactedAccountIds: ['a'],
  },
  accounts: [
    {
      id: 'a',
      readableId: 1,
      displayName: 'Alice',
      billingPeriodDay: 1,
      billingCycleEnabled: true,
      communicationPreferences: { email: false, sms: false },
      primaryContact: { email: null, mobilePhone: null, communicationTypeSubscriptions: [] },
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
  fetchedAt: '2026-06-11T00:00:00Z',
});
const base = { ...DEFAULT_POLICY, minimumOutageHours: 8 };
function Review() {
  const state = useReviewState(context, base, Date.parse('2026-06-11T00:00:00Z'));
  return (
    <>
      <PolicyEditorPanel
        policy={state.policy}
        basePolicy={state.basePolicy}
        onChange={state.setPolicy}
      />
      <ApproveButton
        context={context}
        policy={state.policy}
        accounts={state.result.accounts}
        excludedAccountIds={state.excludedAccountIds}
        totals={state.includedTotalsByCurrency}
      />
      <ReviewTable
        context={context}
        accounts={state.result.accounts}
        excludedAccountIds={state.excludedAccountIds}
        toggleExcluded={state.toggleExcluded}
      />
    </>
  );
}
function setup() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <Review />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: /Credit policy/ }));
  return screen.getByLabelText(/Minimum outage hours/);
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('recomputes totals and account lines when the minimum changes, and resets to the ISP policy', () => {
  const hours = setup();
  expect(screen.getAllByText('$1.00').length).toBeGreaterThan(0);
  fireEvent.change(hours, { target: { value: '100' } });
  expect(screen.getAllByText('$0.00').length).toBeGreaterThan(0);
  expect(screen.getByText('No plans credited')).toBeDefined();
  expect(screen.getByText('Modified')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Reset to ISP policy' }));
  expect((hours as HTMLInputElement).value).toBe('8');
  expect(screen.getAllByText('$1.00').length).toBeGreaterThan(0);
  expect(screen.queryByText('Modified')).toBeNull();
});
it('updates internet lines when their category is unchecked', () => {
  setup();
  fireEvent.click(screen.getByLabelText('INTERNET_PLAN'));
  expect(screen.getAllByText('$0.00').length).toBeGreaterThan(0);
  expect(screen.getByText('No plans credited')).toBeDefined();
});
it('keeps the last valid policy when hours are invalid', () => {
  const hours = setup();
  fireEvent.change(hours, { target: { value: '-1' } });
  expect(screen.getByRole('alert').textContent).toMatch(/half-hour increments/);
  expect(screen.getAllByText('$1.00').length).toBeGreaterThan(0);
  fireEvent.change(hours, { target: { value: '1.25' } });
  expect(screen.getByRole('alert').textContent).toMatch(/half-hour increments/);
  expect(screen.getAllByText('$1.00').length).toBeGreaterThan(0);
  fireEvent.click(screen.getByRole('button', { name: 'Reset to ISP policy' }));
  expect((hours as HTMLInputElement).value).toBe('8');
  expect(screen.queryByRole('alert')).toBeNull();
});
it('sends the edited policy on approval', async () => {
  const fetchMock = vi.fn((url: string, init: RequestInit) => {
    expect(url).toContain('/approve');
    expect(typeof init.body).toBe('string');
    return Promise.resolve(new Response('failure', { status: 500 }));
  });
  vi.stubGlobal('fetch', fetchMock);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const hours = setup();
  fireEvent.change(hours, { target: { value: '12' } });
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirm approval' }),
  );
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  const request = fetchMock.mock.calls[0]?.[1];
  if (!request) throw new Error('Approval request missing');
  if (typeof request.body !== 'string') throw new Error('Approval body missing');
  const body = approveRequestSchema.parse(JSON.parse(request.body) as unknown);
  expect(body.policy.minimumOutageHours).toBe(12);
});
