import { fireEvent, render, screen, within } from '@testing-library/react';
import { DEFAULT_POLICY, incidentContextResponseSchema } from '@oca/shared';
import { computeCredits } from '@oca/core';
import { expect, it } from 'vitest';
import { NoticesPanel } from './NoticesPanel.js';

it('counts channels, previews messages, and omits excluded accounts', () => {
  const accounts = [
    { id: 'email', displayName: 'Alice', email: true, sms: true },
    { id: 'sms', displayName: 'Bob', email: false, sms: true },
    { id: 'skip', displayName: 'Cara', email: false, sms: false },
    { id: 'excluded', displayName: 'Dan', email: true, sms: true },
  ];
  const context = incidentContextResponseSchema.parse({
    incident: {
      id: 'i',
      readableId: 1,
      name: 'Outage',
      status: 'RESOLVED',
      severity: 'HIGH',
      startedAt: '2026-06-10T00:00:00Z',
      resolvedAt: '2026-06-13T00:00:00Z',
      estimatedResolvedAt: null,
      impactedAccountIds: accounts.map((a) => a.id),
    },
    accounts: accounts.map((a, i) => ({
      id: a.id,
      readableId: i + 1,
      displayName: a.displayName,
      billingPeriodDay: 1,
      billingCycleEnabled: true,
      communicationPreferences: { email: a.email, sms: a.sms },
      primaryContact: {
        email: 'a@example.com',
        mobilePhone: '123',
        communicationTypeSubscriptions: [],
      },
    })),
    subscriptions: [],
    fetchedAt: '2026-06-14T00:00:00Z',
    priorRuns: [],
  });
  const base = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-06-14T00:00:00Z'));
  const result = {
    ...base,
    accounts: accounts.map((a) => ({
      accountId: a.id,
      totalsByCurrency: { USD: 100 },
      lines: [
        {
          subscriptionId: 's',
          accountId: a.id,
          productName: 'Internet',
          currency: 'USD' as const,
          monthlyPriceCents: 1000,
          affectedHours: 72,
          creditedDays: 3,
          periodDays: 30,
          creditCents: 100,
          credited: true,
          reason: null,
          steps: [],
          warnings: [],
        },
      ],
    })),
  };
  render(<NoticesPanel context={context} result={result} excludedAccountIds={['excluded']} />);
  expect(screen.getByText('Email: 1')).toBeTruthy();
  expect(screen.getByText('SMS: 1')).toBeTruthy();
  expect(screen.getByText('Skipped: 1')).toBeTruthy();
  expect(screen.getByText('Skipped: Opted out')).toBeTruthy();
  expect(screen.queryByText('Dan')).toBeNull();
  fireEvent.click(
    within(screen.getByText('Alice').closest('tr')!).getByRole('button', { name: 'Preview' }),
  );
  expect(screen.getByText(/Subject: Service credit/)).toBeTruthy();
  expect(screen.getByText(/Hello Alice/).textContent).toContain('$1.00 USD');
  fireEvent.click(
    within(screen.getByText('Bob').closest('tr')!).getByRole('button', { name: 'Preview' }),
  );
  expect(screen.getByText(/Hello Bob/).textContent).toContain('$1.00 USD');
});
