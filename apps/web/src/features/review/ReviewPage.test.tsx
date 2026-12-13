import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { computeCredits, explainLine } from '@oca/core';
import { DEFAULT_POLICY, incidentContextSchema } from '@oca/shared';
import { act, cleanup, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { formatMoney } from '../../money.js';
import { ReviewTable } from './ReviewTable.js';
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
  expect(screen.getByText('24h 0m').tagName).toBe('STRONG');
  expect(screen.getByText(/Jun 10, 2026, 00:00 → now UTC/)).toBeDefined();
  expect(screen.getByText('Total credit')).toBeDefined();
  expect(screen.getByText('Credited').nextElementSibling?.textContent).toBe('2');
  expect(screen.getByText('No credit owed').nextElementSibling?.textContent).toBe('0');
  expect(screen.getByText('Excluded (by you)').nextElementSibling?.textContent).toBe('0');
  expect(screen.getByText('USD').parentElement?.textContent).toContain('1.00');
  expect(screen.getByText('CAD').parentElement?.textContent).toContain('1.00');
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

it('shows account rows and updates totals when excluded', async () => {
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
  const checkbox = await screen.findByRole('checkbox', { name: 'Exclude a (#1)' });
  expect(screen.getByRole('button', { name: 'a (#1)' })).toBeDefined();
  fireEvent.click(checkbox);
  expect(screen.queryByText('USD')).toBeNull();
  fireEvent.click(checkbox);
  expect(screen.getByText('USD').parentElement?.textContent).toContain('1.00');
});

it('expands subscription explanations and conditionally shows deltas', () => {
  const result = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'));
  const line = result.accounts[0]!.lines[0]!;
  const props = {
    accounts: result.accounts,
    context,
    excludedAccountIds: [],
    toggleExcluded: vi.fn(),
  };
  const { rerender } = render(<ReviewTable {...props} />);
  expect(screen.queryByText('Delta')).toBeNull();
  const button = screen.getByRole('button', { name: 'a (#1)' });
  button.focus();
  expect(document.activeElement).toBe(button);
  fireEvent.click(button);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(screen.getAllByText(explainLine(line)).length).toBeGreaterThan(0);
  expect(screen.getByText(/^\$30\.00.*1 of 30 days.*\$1\.00$/)).toBeDefined();
  expect(screen.getAllByText('1 plan credited').length).toBeGreaterThan(0);
  const rows = screen.getAllByRole('row');
  expect(rows[2]!.children.length).toBe(rows[0]!.children.length);
  fireEvent.click(button);
  expect(button.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(button);
  rerender(
    <ReviewTable
      {...props}
      accounts={[{ ...result.accounts[0]!, lines: [{ ...line, deltaCents: 0 }] }]}
    />,
  );
  expect(screen.getByText('Delta')).toBeDefined();
});

it('shows the uncapped calculation before the capped credit', () => {
  const result = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'));
  const account = result.accounts[0]!;
  const line = account.lines[0]!;
  const steps = line.steps.map((step) =>
    step.kind === 'proration'
      ? { ...step, creditedDays: 60, roundedCents: 6000, rawCents: 6000 }
      : step,
  );
  steps.push({ kind: 'cap', uncappedCents: 6000, capCents: 3000 });
  render(
    <ReviewTable
      accounts={[{ ...account, lines: [{ ...line, creditCents: 3000, steps }] }]}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'a (#1)' }));
  expect(screen.getByText(/60 of 30 days = \$60\.00, capped at \$30\.00/)).toBeDefined();
});

it('shows fractional days as hours without floating-point noise', () => {
  const result = computeCredits(
    context,
    { ...DEFAULT_POLICY, roundUpToWholeDays: false, minimumOutageHours: 0 },
    Date.parse('2026-06-10T01:00:00Z'),
  );
  render(
    <ReviewTable
      accounts={result.accounts}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'a (#1)' }));
  expect(screen.getAllByText(/1h of 720h/).length).toBeGreaterThan(0);
});

it('shows a zero credit reason and handles malformed explanations', () => {
  const result = computeCredits(
    context,
    { ...DEFAULT_POLICY, minimumOutageHours: 100 },
    Date.parse('2026-06-11T00:00:00Z'),
  );
  const line = result.accounts[0]!.lines[0]!;
  const props = {
    accounts: [result.accounts[0]!],
    context,
    excludedAccountIds: [],
    toggleExcluded: vi.fn(),
  };
  const { rerender } = render(<ReviewTable {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'a (#1)' }));
  expect(screen.getAllByText(/under the 100h minimum/).length).toBeGreaterThan(0);
  rerender(
    <ReviewTable
      {...props}
      accounts={[{ ...result.accounts[0]!, lines: [{ ...line, steps: [] }] }]}
    />,
  );
  expect(screen.getAllByText('Explanation unavailable').length).toBeGreaterThan(0);
  const credited = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'))
    .accounts[0]!.lines[0]!;
  rerender(
    <ReviewTable
      {...props}
      accounts={[
        {
          ...result.accounts[0]!,
          lines: [
            { ...credited, steps: credited.steps.filter((step) => step.kind !== 'serviceOverlap') },
          ],
        },
      ]}
    />,
  );
  expect(screen.getAllByText('Explanation unavailable').length).toBeGreaterThan(0);
});

it('shows no credit for accounts without currency totals', () => {
  const result = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'));
  const account = result.accounts[0]!;
  const { rerender } = render(
    <ReviewTable
      accounts={[{ ...account, lines: [], totalsByCurrency: {} }]}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getAllByText('No credit').length).toBeGreaterThan(0);
  expect(screen.getByText('No credit owed')).toBeDefined();
  expect(screen.queryByRole('checkbox')).toBeNull();
  rerender(
    <ReviewTable
      accounts={[
        {
          ...account,
          lines: [{ ...account.lines[0]!, currency: 'UNKNOWN' }],
          totalsByCurrency: {},
        },
      ]}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getAllByText('No credit').length).toBeGreaterThan(0);
});

it('filters and sorts accounts without changing totals', async () => {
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
  await screen.findByRole('heading', { name: 'Fiber outage' });
  fireEvent.change(screen.getByLabelText('Search accounts'), { target: { value: 'a' } });
  expect(screen.getByText('Showing 1 of 2 accounts')).toBeDefined();
  expect(screen.getByText('CAD').parentElement?.textContent).toContain('1.00');
  fireEvent.change(screen.getByLabelText('Search accounts'), { target: { value: '' } });
  const header = screen.getByRole('columnheader', { name: /Account/ });
  fireEvent.click(screen.getByRole('button', { name: /Account/ }));
  expect(header.getAttribute('aria-sort')).toBe('ascending');
  fireEvent.click(screen.getByRole('button', { name: /Account/ }));
  expect(header.getAttribute('aria-sort')).toBe('descending');
});

it('collapses identical plan badges', () => {
  const account = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'))
    .accounts[0]!;
  const line = account.lines[0]!;
  render(
    <ReviewTable
      accounts={[{ ...account, lines: [line, { ...line, subscriptionId: 'second' }] }]}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getByText('Internet ×2')).toBeDefined();
});

it('retains exclusions across a temporary zero credit and changes to other accounts', () => {
  const { result } = renderHook(() =>
    useReviewState(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z')),
  );
  act(() => result.current.toggleExcluded('a'));
  act(() => result.current.setPolicy({ ...DEFAULT_POLICY, minimumOutageHours: 100 }));
  expect(result.current.excludedAccountIds).toEqual([]);
  act(() => result.current.toggleExcluded('b'));
  act(() => result.current.setPolicy(DEFAULT_POLICY));
  expect(result.current.excludedAccountIds).toEqual(['a', 'b']);
});
it('shows a reason for a zero-price plan', () => {
  const free = {
    ...context,
    subscriptions: context.subscriptions.map((subscription) => ({
      ...subscription,
      productVersion: { ...subscription.productVersion, priceCents: 0 },
    })),
  };
  const accounts = computeCredits(
    free,
    DEFAULT_POLICY,
    Date.parse('2026-06-11T00:00:00Z'),
  ).accounts;
  render(
    <ReviewTable
      accounts={[
        {
          ...accounts[0]!,
          lines: [accounts[0]!.lines[0]!, { ...accounts[0]!.lines[0]!, subscriptionId: 'second' }],
        },
      ]}
      context={free}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getByText('Zero price')).toBeDefined();
  expect(screen.getByText('No plans credited')).toBeDefined();
});

it('groups repeated plans by credit state', () => {
  const account = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'))
    .accounts[0]!;
  const line = account.lines[0]!;
  render(
    <ReviewTable
      accounts={[
        {
          ...account,
          lines: [
            { ...line, subscriptionId: 'third', credited: false },
            line,
            { ...line, subscriptionId: 'second' },
          ],
        },
      ]}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  const credited = screen.getByText('Internet ×2');
  const uncredited = screen.getByLabelText('Internet, not credited');
  expect(uncredited.textContent).toBe('Internet');
  expect(
    credited.compareDocumentPosition(uncredited) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(credited.className).toContain('bg-surface-muted');
});

it.each(['CANCELLED', 'SUSPENDED'] as const)('shows missing end date warning for %s', (status) => {
  const changed = {
    ...context,
    subscriptions: context.subscriptions.map((sub, index) =>
      index === 0 ? { ...sub, status } : sub,
    ),
  };
  const accounts = computeCredits(
    changed,
    DEFAULT_POLICY,
    Date.parse('2026-06-11T00:00:00Z'),
  ).accounts;
  render(
    <ReviewTable
      accounts={accounts}
      context={changed}
      excludedAccountIds={[]}
      toggleExcluded={() => {}}
    />,
  );
  expect(screen.getByTitle('No end date — credited for the full outage')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: /a \(#1\)/ }));
  expect(screen.getByText('No end date — credited for the full outage')).toBeTruthy();
});

it('does not claim full outage credit for a partial service interval', () => {
  const changed = {
    ...context,
    subscriptions: context.subscriptions.map((sub, index) =>
      index === 0
        ? { ...sub, status: 'SUSPENDED' as const, unassignedAt: '2026-06-10T12:00:00Z' }
        : sub,
    ),
  };
  const accounts = computeCredits(
    changed,
    DEFAULT_POLICY,
    Date.parse('2026-06-11T00:00:00Z'),
  ).accounts;
  render(
    <ReviewTable
      accounts={accounts}
      context={changed}
      excludedAccountIds={[]}
      toggleExcluded={() => {}}
    />,
  );
  expect(screen.getByTitle('No end date — service end date unavailable')).toBeTruthy();
});

it('shows prior credits and deltas from the incident context', async () => {
  vi.setSystemTime(new Date('2026-06-11T00:00:00Z'));
  const priorRuns = [
    {
      id: 'run-1',
      incidentId: 'i',
      runNumber: 1,
      approvedAt: '2026-06-10T12:00:00Z',
      incidentSnapshot: {
        name: 'Fiber outage',
        startedAt: '2026-06-10T00:00:00Z',
        resolvedAt: '2026-06-10T12:00:00Z',
        impactedAccountIds: ['a', 'b'],
      },
      policy: DEFAULT_POLICY,
      lines: [
        {
          accountId: 'a',
          subscriptionId: 'a',
          creditCents: 40,
          currency: 'USD',
          explanation: 'Prior credit',
        },
      ],
      excludedAccountIds: [],
      totals: { USD: 40 },
    },
  ];
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        Response.json(url === '/api/policy' ? DEFAULT_POLICY : { ...context, priorRuns }),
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
  expect(await screen.findByText('Previously credited')).toBeDefined();
  expect(screen.getByText('Delta')).toBeDefined();
  expect(screen.getByText('USD').parentElement?.textContent).toContain('0.60');
});
