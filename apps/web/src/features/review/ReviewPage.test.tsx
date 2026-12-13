import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DEFAULT_POLICY, incidentContextSchema } from '@oca/shared';
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { formatMoney } from '../../money.js';
import { ReviewPage } from './ReviewPage.js';
import { useReviewState } from './useReviewState.js';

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
  vi.useRealTimers();
});
it('computes credits and updates totals when an account is excluded and restored', () => {
  const { result } = renderHook(() =>
    useReviewState(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z')),
  );
  expect(result.current.result.totalsByCurrency).toEqual({ USD: 100, CAD: 100 });
  act(() => result.current.toggleExcluded('a'));
  expect(result.current.includedTotalsByCurrency).toEqual({ CAD: 100 });
  act(() => result.current.toggleExcluded('a'));
  expect(result.current.includedTotalsByCurrency).toEqual({ USD: 100, CAD: 100 });
});
it('shows the ongoing window and totals by currency', async () => {
  vi.setSystemTime(new Date('2026-06-11T00:00:00Z'));
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        Response.json(url === '/api/policy' ? DEFAULT_POLICY : { ...context, priorRuns: [] }),
      ),
    ),
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReviewPage id="i" />
    </QueryClientProvider>,
  );
  expect(await screen.findByRole('heading', { name: 'Fiber outage' })).toBeDefined();
  expect(screen.getByText(/Provisional preview/)).toBeDefined();
  expect(screen.getByText(/Duration: 24h 0m/)).toBeDefined();
  expect(screen.getByText(/USD.*1\.00/)).toBeDefined();
  expect(screen.getByText(/CAD.*1\.00/)).toBeDefined();
});
it('shows an error when the context request fails', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        url === '/api/policy'
          ? Response.json(DEFAULT_POLICY)
          : Response.json({ error: 'UPSTREAM_ERROR' }, { status: 502 }),
      ),
    ),
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReviewPage id="i" />
    </QueryClientProvider>,
  );
  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'Could not load review. Please reload the page.',
  );
});

it('preserves cents for currencies whose usual display has no decimals', () => {
  expect(formatMoney(5799, 'COP')).toMatch(/57[.,]99/);
});
