import { fireEvent, render, screen, within } from '@testing-library/react';
import { DEFAULT_POLICY, incidentContextResponseSchema } from '@oca/shared';
import { computeCredits, draftNotices, DEFAULT_NOTICE_TEMPLATES } from '@oca/core';
import { expect, it } from 'vitest';
import { useState } from 'react';
import type { Notice, NoticeTemplates } from '@oca/shared';
import { NoticesPanel } from './NoticesPanel.js';

it('counts channels, previews messages, and omits excluded accounts', () => {
  const accounts = [
    { id: 'email', displayName: 'Alice', email: true, sms: true },
    { id: 'sms', displayName: 'Bob', email: true, sms: true },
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
  function Harness() {
    const [templates, setTemplates] = useState<NoticeTemplates>(DEFAULT_NOTICE_TEMPLATES);
    const [overrides, setOverrides] = useState<Record<string, Notice>>({});
    const notices = draftNotices(context, result, templates)
      .filter((n) => n.accountId !== 'excluded')
      .map((n) => overrides[n.accountId] ?? n);
    return (
      <NoticesPanel
        context={context}
        notices={notices}
        templates={templates}
        setTemplates={setTemplates}
        overrides={overrides}
        setOverrides={setOverrides}
      />
    );
  }
  render(<Harness />);
  expect(screen.queryByText('Dan')).toBeNull();
  expect(screen.getByText(/Cara \(#3\) \(Opted out\)/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Email body'), {
    target: { value: 'Hello {customerName}' },
  });
  expect(screen.getAllByText('Hello Alice')).toHaveLength(2);
  expect(screen.getAllByText('Hello Bob')).toHaveLength(2);
  const card = screen.getByText('Alice (#1)').closest('.min-w-0')!;
  expect(card.querySelector('details')?.open).toBe(false);
  fireEvent.click(within(card as HTMLElement).getByText('Alice (#1)'));
  expect(card.querySelector('details')?.open).toBe(true);
  fireEvent.click(
    within(card as HTMLElement).getByRole('button', { name: 'Edit for this customer' }),
  );
  fireEvent.change(within(card as HTMLElement).getByLabelText('Message'), {
    target: { value: 'Personal' },
  });
  fireEvent.change(screen.getByLabelText('Email body'), {
    target: { value: 'Changed {customerName}' },
  });
  expect(screen.getAllByText('Changed Bob')).toHaveLength(2);
  expect(within(card as HTMLElement).getByLabelText<HTMLTextAreaElement>('Message').value).toBe(
    'Personal',
  );
  fireEvent.click(within(card as HTMLElement).getByRole('button', { name: 'Use template' }));
  expect(within(card as HTMLElement).getAllByText('Changed Alice').length).toBeGreaterThan(0);
});
