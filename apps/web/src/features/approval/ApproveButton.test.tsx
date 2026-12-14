import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DEFAULT_POLICY, incidentContextSchema } from '@oca/shared';
import { computeCredits } from '@oca/core';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApproveButton } from './ApproveButton.js';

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
  subscriptions: ['a', 'b'].map((id) => ({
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
  })),
  fetchedAt: '2026-06-11T00:00:00Z',
});
const accounts = computeCredits(context, DEFAULT_POLICY, Date.now()).accounts;
const props = {
  context,
  policy: DEFAULT_POLICY,
  accounts,
  excludedAccountIds: ['b'],
  totals: { USD: 100 },
};
function renderApproval(element: React.ReactElement) {
  return render(<QueryClientProvider client={new QueryClient()}>{element}</QueryClientProvider>);
}
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('disables approval for ongoing incidents and zero totals', () => {
  const { rerender } = renderApproval(
    <ApproveButton
      {...props}
      context={{
        ...context,
        incident: { ...context.incident, status: 'ONGOING', resolvedAt: null },
      }}
    />,
  );
  expect(screen.getByRole('button', { name: 'Approve' })).toHaveProperty('disabled', true);
  rerender(
    <QueryClientProvider client={new QueryClient()}>
      <ApproveButton {...props} totals={{ USD: 0 }} />
    </QueryClientProvider>,
  );
  expect(screen.getByRole('button', { name: 'Approve' })).toHaveProperty('disabled', true);
});
it('confirms counts and downloads the approved CSV', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(
      Response.json({ runRef: 'ref', csv: 'header', csvFileName: 'credits.csv', notes: [] }),
    );
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn().mockReturnValue('blob:test'),
    revokeObjectURL: vi.fn(),
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  renderApproval(
    <ApproveButton
      {...props}
      notices={[{ accountId: 'a', channel: 'email', subject: 'Subject', body: 'Hello' }]}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  expect(screen.getByText('Credit 1 accounts')).toBeDefined();
  expect(screen.getByText('Notify 1 customers (1 by email, 0 by SMS)')).toBeDefined();
  expect(screen.getByText('1 excluded (by you)')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  await waitFor(() => expect(click).toHaveBeenCalled());
  expect(fetchMock).toHaveBeenCalledWith(
    '/api/incidents/i/approve',
    expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        policy: DEFAULT_POLICY,
        excludedAccountIds: ['b'],
        expectedTotalsByCurrency: { USD: 100 },
        notices: [{ accountId: 'a', channel: 'email', subject: 'Subject', body: 'Hello' }],
      }),
    }),
  );
  expect((click.mock.instances[0] as HTMLAnchorElement).download).toBe('credits.csv');
});

it('keeps the dialog open when approval fails', async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(Response.json({ error: 'INCIDENT_NOT_RESOLVED' }, { status: 409 })),
  );
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  renderApproval(<ApproveButton {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'This incident is no longer resolved. Reload the review.',
  );
  expect(screen.getByRole('dialog')).toBeDefined();
  expect(click).not.toHaveBeenCalled();
});

it('shows note results, downloads again and retries the same approval safely', async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const first = {
    runRef: 'ref',
    csv: 'header',
    csvFileName: 'credits.csv',
    notes: [
      { accountId: 'a', status: 'created', notice: 'email' },
      { accountId: 'b', status: 'failed', message: 'Unavailable' },
    ],
  };
  const second = {
    ...first,
    notes: [
      { accountId: 'a', status: 'already-existed', notice: 'sms' },
      { accountId: 'b', status: 'already-existed' },
    ],
  };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(Response.json(first))
    .mockResolvedValueOnce(Response.json(second));
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn().mockReturnValue('blob:test'),
    revokeObjectURL: vi.fn(),
  });
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  renderApproval(<ApproveButton {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  expect(await screen.findAllByText(/1. Account credited/)).toHaveLength(2);
  expect(screen.getByText(/2. Email sent/)).toBeDefined();
  expect(screen.getByText(/2. Not done/)).toBeDefined();
  expect(screen.getByText('Retry the failed notes to get the CSV.')).toBeDefined();
  expect(screen.getByText('Failed: Unavailable')).toBeDefined();
  expect(screen.queryByRole('button', { name: 'Download CSV again' })).toBeNull();
  expect(click).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Retry failed notes' }));
  await waitFor(() =>
    expect(screen.getAllByText(/2. Existing note; notice unknown/)).toHaveLength(2),
  );
  expect(click).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenNthCalledWith(
    2,
    '/api/incidents/i/approve',
    expect.objectContaining({
      body: JSON.stringify({
        policy: DEFAULT_POLICY,
        excludedAccountIds: ['b'],
        expectedTotalsByCurrency: { USD: 100 },
        notices: [],
      }),
    }),
  );
});

it('reloads fresh context after a totals mismatch', async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ error: 'TOTALS_MISMATCH', serverTotals: { USD: 200 } }, { status: 409 }),
    )
    .mockResolvedValueOnce(Response.json({ ...context, priorRuns: [] }));
  vi.stubGlobal('fetch', fetchMock);
  renderApproval(<ApproveButton {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  expect(
    await screen.findByText(/incident or account data changed since you loaded it/i),
  ).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Reload review' }));
  await waitFor(() =>
    expect(fetchMock).toHaveBeenCalledWith('/api/incidents/i/context?fresh=1', undefined),
  );
  await waitFor(() => expect(screen.queryByText(/incident or account data changed/i)).toBeNull());
});

it('disables retry when a retry detects stale data', async () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn().mockReturnValue('blob:test'),
    revokeObjectURL: vi.fn(),
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          runRef: 'ref',
          csv: 'header',
          csvFileName: 'credits.csv',
          notes: [{ accountId: 'a', status: 'failed', message: 'Unavailable' }],
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ error: 'TOTALS_MISMATCH', serverTotals: { USD: 200 } }, { status: 409 }),
      ),
  );
  renderApproval(<ApproveButton {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Retry failed notes' }));
  await screen.findByText(/incident or account data changed since you loaded it/i);
  expect(screen.getByRole('button', { name: 'Retry failed notes' })).toHaveProperty(
    'disabled',
    true,
  );
});

it('explains credited, zero and excluded groups', () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const zero = { ...accounts[0]!, accountId: 'zero', totalsByCurrency: {}, lines: [] };
  renderApproval(<ApproveButton {...props} accounts={[...accounts, zero]} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  expect(screen.getByText('Credit 1 accounts')).toBeDefined();
  expect(screen.getByText('1 no credit owed')).toBeDefined();
  expect(screen.getByText('No subscriptions')).toBeDefined();
  expect(screen.getByText('1 excluded (by you)')).toBeDefined();
});

it.each(['Cancel', 'Escape'])('closes the dialog with %s', async (action) => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  renderApproval(<ApproveButton {...props} />);
  expect(screen.getByText('Total credit')).toBeDefined();
  expect(screen.getByText('$1.00')).toBeDefined();
  expect(screen.getByText('Credited').nextSibling?.textContent).toBe('1');
  expect(screen.getByText('Excluded (by you)').nextSibling?.textContent).toBe('1');
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  if (action === 'Cancel') fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  else fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});

it('starts downloaded CSV blobs with a UTF-8 BOM', async () => {
  const { downloadCsv } = await import('./ApprovalResult.js');
  const create = vi.fn<(blob: Blob) => string>().mockReturnValue('blob:test');
  vi.stubGlobal('URL', { createObjectURL: create, revokeObjectURL: vi.fn() });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  downloadCsv({ runRef: 'ref', csv: 'header', csvFileName: 'credits.csv', notes: [] });
  const blob: Blob = create.mock.calls[0]![0];
  const reader = new FileReader();
  const bytes = await new Promise<ArrayBuffer>((resolve, reject) => {
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(blob);
  });
  expect([...new Uint8Array(bytes).slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
});

it('counts prior coverage separately', () => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const covered = {
    ...accounts[0]!,
    accountId: 'covered',
    totalsByCurrency: {},
    lines: accounts[0]!.lines.map((line) => ({
      ...line,
      deltaCents: 0,
      previouslyCreditedCents: 100,
    })),
  };
  renderApproval(<ApproveButton {...props} accounts={[...accounts, covered]} />);
  expect(screen.getByText('Already credited').nextSibling?.textContent).toBe('1');
  expect(screen.getByText('No credit owed').nextSibling?.textContent).toBe('0');
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  expect(screen.getByText('1 already credited')).toBeDefined();
});

it('explains known and unknown skipped notice reasons', async () => {
  const { ApprovalResult } = await import('./ApprovalResult.js');
  render(
    <ApprovalResult
      context={context}
      pending={false}
      onRetry={() => {}}
      notices={[{ accountId: 'a', channel: 'skipped', skipReason: 'no-contact-point', body: '' }]}
      response={{
        runRef: 'ref',
        csv: '',
        csvFileName: 'x.csv',
        notes: [
          { accountId: 'a', status: 'created', notice: 'none' },
          { accountId: 'b', status: 'created', notice: 'none' },
        ],
      }}
    />,
  );
  expect(screen.getByText(/No notice: No contact point/)).toBeDefined();
  expect(screen.getByText(/No notice: No notice provided/)).toBeDefined();
});
