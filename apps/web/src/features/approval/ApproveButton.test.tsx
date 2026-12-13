import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DEFAULT_POLICY, incidentContextSchema } from '@oca/shared';
import { computeCredits } from '@oca/core';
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
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
it('disables approval for ongoing incidents and zero totals', () => {
  const { rerender } = render(
    <ApproveButton
      {...props}
      context={{
        ...context,
        incident: { ...context.incident, status: 'ONGOING', resolvedAt: null },
      }}
    />,
  );
  expect(screen.getByRole('button', { name: 'Approve' })).toHaveProperty('disabled', true);
  rerender(<ApproveButton {...props} totals={{ USD: 0 }} />);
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
  render(<ApproveButton {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  expect(screen.getByText('Accounts included: 1')).toBeDefined();
  expect(screen.getByText('Accounts excluded: 1')).toBeDefined();
  expect(screen.getByText('This writes a note on 1 accounts in gaiia.')).toBeDefined();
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
  render(<ApproveButton {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }));
  fireEvent.click(screen.getByRole('button', { name: 'Confirm approval' }));
  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    'This incident is no longer resolved. Reload the review.',
  );
  expect(screen.getByRole('dialog')).toBeDefined();
  expect(click).not.toHaveBeenCalled();
});
