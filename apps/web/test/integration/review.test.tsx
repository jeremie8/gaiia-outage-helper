// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DEFAULT_POLICY, incidentContextSchema } from '@oca/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ReviewPage } from '../../src/features/review/ReviewPage.js';

const context = incidentContextSchema.parse({
  incident: {
    id: 'i',
    readableId: 1,
    name: 'Fiber outage',
    status: 'ONGOING',
    severity: 'HIGH',
    startedAt: '2026-06-10T00:00:00Z',
    resolvedAt: null,
    estimatedResolvedAt: null,
    impactedAccountIds: ['a', 'b'],
  },
  accounts: ['a', 'b'].map((id) => ({
    id,
    readableId: 1,
    displayName: id,
    billingPeriodDay: 1,
    billingCycleEnabled: true,
    communicationPreferences: { email: false, sms: false },
    primaryContact: { email: null, mobilePhone: null, communicationTypeSubscriptions: [] },
  })),
  subscriptions: ['a', 'b'].map((id, index) => ({
    id,
    accountId: id,
    status: 'ACTIVE',
    quantity: 1,
    activatedAt: '2026-01-01T00:00:00Z',
    suspendedAt: null,
    unassignedAt: null,
    customPriceCents: null,
    discountedPriceCents: null,
    customPercent: null,
    productVersion: {
      id,
      priceCents: 3000,
      currency: index ? 'CAD' : 'USD',
      paymentStrategy: 'RECURRING',
      usageType: null,
    },
    product: {
      name: 'Internet',
      type: 'DEBIT',
      categoryName: 'Internet',
      categoryType: 'INTERNET_PLAN',
    },
  })),
  fetchedAt: '2026-06-10T00:00:00Z',
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
it('sends edited notices only for included customers', async () => {
  const resolved = {
    ...context,
    incident: { ...context.incident, status: 'RESOLVED', resolvedAt: '2026-06-10T12:00:00Z' },
    accounts: context.accounts.map((a) => ({
      ...a,
      communicationPreferences: { email: true, sms: false },
      primaryContact: {
        email: `${a.id}@example.com`,
        mobilePhone: null,
        communicationTypeSubscriptions: [],
      },
    })),
    priorRuns: [],
  };
  let policy = DEFAULT_POLICY;
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    if (init?.method === 'PUT') policy = { ...DEFAULT_POLICY, roundUpToWholeDays: false };
    return Promise.resolve(
      url.endsWith('/approve')
        ? Response.json({ runRef: 'run', csv: '', csvFileName: 'credits.csv', notes: [] })
        : Response.json(
            String(url).endsWith('/policy') ? { policy, source: 'incident' } : resolved,
          ),
    );
  });
  vi.stubGlobal('fetch', fetchMock);
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '');
  };
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal('URL', { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReviewPage id="i" />
    </QueryClientProvider>,
  );
  await screen.findByRole('heading', { name: 'Fiber outage' });
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for this incident' }));
  fireEvent.click(await screen.findByLabelText(/Round up/));
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() => expect(screen.getByText('USD').parentElement?.textContent).toContain('0.50'));
  const totals = screen.getAllByText('Total credit');
  expect(totals).toHaveLength(1);
  expect(totals[0]!.closest('[role="tabpanel"]')).toBeNull();
  const policyButton = screen.getByRole('button', { name: 'Credit policy for this incident' });
  const topNext = screen.getAllByRole('button', { name: 'Next: review notices' })[0]!;
  expect(policyButton.parentElement?.parentElement?.parentElement).toBe(topNext.parentElement);
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Exclude b (#1)' }));
  fireEvent.click(screen.getAllByRole('button', { name: 'Next: review notices' })[0]!);
  expect(screen.getAllByText('Total credit')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: 'Next: review notices' })).toBeNull();
  expect(policyButton.parentElement?.parentElement?.parentElement).toBe(
    screen.getAllByRole('button', { name: 'Approve' })[0]!.parentElement,
  );
  fireEvent.click(screen.getByRole('button', { name: 'a (#1)' }));
  expect(screen.getAllByText(/providing a \$0.50 USD credit/)).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Edit for this customer' }));
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Personal credit' } });
  fireEvent.click(screen.getAllByRole('button', { name: 'Approve' })[1]!);
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  await vi.waitFor(() =>
    expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/approve'))).toBe(true),
  );
  const call = fetchMock.mock.calls.find(([url]) => url.endsWith('/approve'))!;
  expect(typeof call[1]?.body).toBe('string');
  const body = JSON.parse(call[1]?.body as string) as {
    policy: typeof DEFAULT_POLICY;
    notices: { accountId: string; body: string }[];
  };
  expect(body.policy.roundUpToWholeDays).toBe(false);
  expect(body.notices).toEqual([
    expect.objectContaining({ accountId: 'a', body: 'Personal credit' }),
  ]);
});
