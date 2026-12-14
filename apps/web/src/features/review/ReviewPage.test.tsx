import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { computeCredits, explainLine } from '@oca/core';
import { DEFAULT_POLICY, incidentContextSchema } from '@oca/shared';
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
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
        Response.json(
          String(url).endsWith('/policy')
            ? { policy: DEFAULT_POLICY, source: 'default' }
            : { ...context, priorRuns: [] },
        ),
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
        String(url).endsWith('/policy')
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
        Response.json(
          String(url).endsWith('/policy')
            ? { policy: DEFAULT_POLICY, source: 'default' }
            : { ...context, priorRuns: [] },
        ),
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
  expect(screen.getByText('a (#1)')).toBeDefined();
  fireEvent.click(checkbox);
  expect(screen.queryByText('USD')).toBeNull();
  fireEvent.click(checkbox);
  expect(screen.getByText('USD').parentElement?.textContent).toContain('1.00');
});

it('shows explanations on focus and expands only multiple plans', () => {
  const account = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'))
    .accounts[0]!;
  const line = account.lines[0]!;
  const props = { accounts: [account], context, excludedAccountIds: [], toggleExcluded: vi.fn() };
  const { rerender } = render(<ReviewTable {...props} />);
  expect(screen.queryByRole('button', { name: /plans/ })).toBeNull();
  const trigger = screen.getAllByText(/\$30\.00\/mo/)[0]!;
  fireEvent.focus(trigger);
  expect(screen.getByRole('tooltip').textContent).toContain(explainLine(line));
  fireEvent.keyDown(trigger, { key: 'Escape' });
  expect(screen.queryByRole('tooltip')).toBeNull();
  rerender(
    <ReviewTable
      {...props}
      accounts={[
        { ...account, lines: [line, { ...line, subscriptionId: 'second', creditedDays: 2 }] },
      ]}
    />,
  );
  expect(screen.getByText(/2 plans credited/)).toBeDefined();
  const button = screen.getByRole('button', { name: '2 plans' });
  fireEvent.click(button);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  expect(screen.getAllByRole('row')).toHaveLength(4);
});

it('shows plan overflow and prior credits', () => {
  const account = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'))
    .accounts[0]!;
  const line = account.lines[0]!;
  render(
    <ReviewTable
      accounts={[
        {
          ...account,
          totalsByCurrency: { USD: 0 },
          lines: ['One', 'Two', 'Three', 'Four'].map((productName, index) => ({
            ...line,
            productName,
            subscriptionId: String(index),
            previouslyCreditedCents: 100,
            deltaCents: 0,
          })),
        },
      ]}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getByText('+2')).toBeDefined();
  expect(screen.getByText(/Already credited: \$4.00/)).toBeDefined();
  const cells = screen.getAllByRole('row')[1]!.querySelectorAll('td');
  expect(cells[3]!.textContent).toBe('$4.00');
  expect(cells[4]!.textContent).toBe('$0.00');
  expect(screen.queryByText('No credit owed')).toBeNull();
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
        Response.json(
          String(url).endsWith('/policy')
            ? { policy: DEFAULT_POLICY, source: 'default' }
            : { ...context, priorRuns: [] },
        ),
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
  const { result, rerender } = renderHook(
    ({ policy }) => useReviewState(context, policy, Date.parse('2026-06-11T00:00:00Z')),
    { initialProps: { policy: DEFAULT_POLICY } },
  );
  act(() => result.current.toggleExcluded('a'));
  rerender({ policy: { ...DEFAULT_POLICY, minimumOutageHours: 100 } });
  expect(result.current.excludedAccountIds).toEqual([]);
  act(() => result.current.toggleExcluded('b'));
  rerender({ policy: DEFAULT_POLICY });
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
  expect(screen.getByText(/0 plans credited · 2 not credited/)).toBeDefined();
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
  fireEvent.focus(screen.getAllByText(/\$30\.00\/mo/)[0]!);
  expect(screen.getByRole('tooltip').textContent).toContain(
    'No end date — credited for the full outage',
  );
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
        Response.json(
          String(url).endsWith('/policy')
            ? { policy: DEFAULT_POLICY, source: 'default' }
            : { ...context, priorRuns },
        ),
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

it('switches tabs with the keyboard and hides empty history', async () => {
  vi.setSystemTime(new Date('2026-06-11T00:00:00Z'));
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        Response.json(
          String(url).endsWith('/policy')
            ? { policy: DEFAULT_POLICY, source: 'default' }
            : { ...context, priorRuns: [] },
        ),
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
  const first = await screen.findByRole('tab', { name: '1. Accounts' });
  expect(screen.queryByText(/History \(/)).toBeNull();
  first.focus();
  fireEvent.keyDown(first, { key: 'ArrowRight' });
  const second = screen.getByRole('tab', { name: /2. Customer notices/ });
  expect(second.getAttribute('aria-selected')).toBe('true');
  expect(document.activeElement).toBe(second);
  expect(screen.getByLabelText('Email body')).toBeDefined();
});

it('sends edited notices only for included customers', async () => {
  const resolved = {
    ...context,
    incident: { ...context.incident, status: 'RESOLVED', resolvedAt: '2026-06-11T00:00:00Z' },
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
  const fetchMock = vi.fn((url: string, init?: RequestInit) => {
    void init;
    return Promise.resolve(
      url.endsWith('/approve')
        ? Response.json({ runRef: 'run', csv: '', csvFileName: 'credits.csv', notes: [] })
        : Response.json(
            String(url).endsWith('/policy')
              ? { policy: DEFAULT_POLICY, source: 'default' }
              : resolved,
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
  fireEvent.change(screen.getByLabelText('Email body'), {
    target: { value: 'Credit for {customerName}' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'a (#1)' }));
  fireEvent.click(screen.getByRole('button', { name: 'Edit for this customer' }));
  fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Personal credit' } });
  fireEvent.click(screen.getAllByRole('button', { name: 'Approve' })[1]!);
  expect(screen.getByRole('dialog', { name: 'Confirm approval' })).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  fireEvent.click(screen.getAllByRole('button', { name: 'Approve' })[0]!);
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  await vi.waitFor(() =>
    expect(fetchMock.mock.calls.some(([url]) => url.endsWith('/approve'))).toBe(true),
  );
  const call = fetchMock.mock.calls.find(([url]) => url.endsWith('/approve'))!;
  expect(typeof call[1]?.body).toBe('string');
  const body = JSON.parse(call[1]?.body as string) as {
    notices: { accountId: string; body: string }[];
  };
  expect(body.notices).toEqual([
    expect.objectContaining({ accountId: 'a', body: 'Personal credit' }),
  ]);
});
it('recomputes the review after saving an incident policy', async () => {
  vi.setSystemTime(new Date('2026-06-11T00:00:00Z'));
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  let policy = DEFAULT_POLICY;
  const fetcher = vi.fn((url: string, init?: RequestInit) => {
    if (String(url).endsWith('/policy')) {
      if (init?.method === 'PUT') policy = { ...DEFAULT_POLICY, minimumOutageHours: 48 };
      return Promise.resolve(
        Response.json({ policy, source: init?.method === 'PUT' ? 'incident' : 'default' }),
      );
    }
    return Promise.resolve(Response.json({ ...context, priorRuns: [] }));
  });
  vi.stubGlobal('fetch', fetcher);
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReviewPage id="i" />
    </QueryClientProvider>,
  );
  await screen.findByRole('heading', { name: 'Fiber outage' });
  expect(screen.getByText('Credited').nextElementSibling?.textContent).toBe('2');
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for this incident' }));
  const hours = await screen.findByLabelText(/Minimum affected time/);
  fireEvent.change(hours, { target: { value: '48' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(screen.getByText('Credited').nextElementSibling?.textContent).toBe('0'),
  );
  expect(fetcher).toHaveBeenCalledWith(
    '/api/incidents/i/policy',
    expect.objectContaining({ method: 'PUT' }),
  );
});

it('shows concise explanations and expands each plan separately', () => {
  const partialContext = {
    ...context,
    subscriptions: context.subscriptions.map((sub) => ({
      ...sub,
      activatedAt: '2026-06-12T00:00:00Z',
    })),
  };
  const now = Date.parse('2026-06-13T00:00:00Z');
  const account = computeCredits(partialContext, DEFAULT_POLICY, now).accounts[0]!;
  const line = account.lines[0]!;
  const { rerender } = render(
    <ReviewTable
      accounts={[account]}
      context={partialContext}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.queryByText('Credited time')).toBeNull();
  expect(
    screen.getByText(/1 day of \$30.00\/mo \(30-day period\) · credited 1 of 3 days/),
  ).toBeDefined();
  const roundedContext = {
    ...context,
    subscriptions: context.subscriptions.map((sub) => ({
      ...sub,
      activatedAt: '2026-06-10T20:00:00Z',
    })),
  };
  const rounded = computeCredits(roundedContext, DEFAULT_POLICY, Date.parse('2026-06-11T00:00:00Z'))
    .accounts[0]!;
  rerender(
    <ReviewTable
      accounts={[rounded]}
      context={roundedContext}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getByText(/in service for 4h/)).toBeDefined();
  const full = computeCredits(context, DEFAULT_POLICY, now).accounts[0]!;
  rerender(
    <ReviewTable
      accounts={[full]}
      context={context}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getByText('3 days of $30.00/mo (30-day period)')).toBeDefined();
  expect(screen.queryByText(/credited 3 of 3 days/)).toBeNull();
  const excluded = {
    ...line,
    subscriptionId: 'equipment',
    productName: 'Router',
    credited: false,
    creditCents: 0,
    steps: [
      {
        kind: 'notCredited' as const,
        reason: 'categoryNotCreditable' as const,
        rejectedValue: 'OTHER',
      },
    ],
  };
  rerender(
    <ReviewTable
      accounts={[{ ...account, lines: [line, excluded] }]}
      context={partialContext}
      excludedAccountIds={[]}
      toggleExcluded={vi.fn()}
    />,
  );
  expect(screen.getByText(/1 plan credited · 1 not credited/)).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: /2 plans/ }));
  expect(screen.getByText("Equipment isn't credited")).toBeDefined();
  expect(screen.getByText(/1 day of \$30.00/).closest('tr')?.textContent).toContain('Internet');
  expect(screen.getByText("Equipment isn't credited").closest('tr')?.textContent).toContain(
    'Router',
  );
});

it('pins the totals on both tabs and follows the sentinel', async () => {
  let notify: IntersectionObserverCallback | undefined;
  const disconnect = vi.fn();
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        notify = callback;
      }
      observe() {}
      disconnect = disconnect;
    },
  );
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        Response.json(
          String(url).endsWith('/policy')
            ? { policy: DEFAULT_POLICY, source: 'default' }
            : { ...context, priorRuns: [] },
        ),
      ),
    ),
  );
  const view = render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <ReviewPage id="i" />
    </QueryClientProvider>,
  );
  const bar = (await screen.findByText('Total credit')).closest('.sticky-summary');
  expect(bar).not.toBeNull();
  expect(bar?.classList.contains('sticky-summary-pinned')).toBe(false);
  act(() =>
    notify?.(
      [{ isIntersecting: false, boundingClientRect: { top: 0 } } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    ),
  );
  expect(bar?.classList.contains('sticky-summary-pinned')).toBe(true);
  fireEvent.click(screen.getByRole('tab', { name: /Customer notices/ }));
  expect(screen.getByText('Total credit').closest('.sticky-summary')).toBe(bar);
  act(() =>
    notify?.(
      [{ isIntersecting: true, boundingClientRect: { top: 20 } } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    ),
  );
  expect(bar?.classList.contains('sticky-summary-pinned')).toBe(false);
  view.unmount();
  expect(disconnect).toHaveBeenCalled();
});

it('updates the tall bar fallback as its height changes', async () => {
  let resize: ResizeObserverCallback | undefined;
  let height = 100;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        resize = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => ({ height }) as DOMRect,
  );
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        Response.json(
          String(url).endsWith('/policy')
            ? { policy: DEFAULT_POLICY, source: 'default' }
            : { ...context, priorRuns: [] },
        ),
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
  const bar = (await screen.findByText('Total credit')).closest('.sticky-summary');
  expect(bar?.classList.contains('sticky-summary-tall')).toBe(false);
  height = window.innerHeight / 3 + 1;
  act(() => resize?.([], {} as ResizeObserver));
  expect(bar?.classList.contains('sticky-summary-tall')).toBe(true);
  height = 100;
  act(() => resize?.([], {} as ResizeObserver));
  expect(bar?.classList.contains('sticky-summary-tall')).toBe(false);
  vi.restoreAllMocks();
});
