import type { CreditResult, Currency, IncidentContext, Notice, NoticeTemplates } from '@oca/shared';
import { payableCents, payableLines } from '../credits/payable.js';
import { formatDateTime, formatDay, formatHours, formatMoney } from '../format.js';

export const NOTICE_PLACEHOLDERS = [
  { name: 'customerName', description: 'Customer name' },
  { name: 'amount', description: 'Credit amount' },
  { name: 'outageStart', description: 'Outage start in UTC' },
  { name: 'outageStartDate', description: 'Outage start date in UTC' },
  { name: 'outageEnd', description: 'Outage end in UTC' },
  { name: 'outageDuration', description: 'Outage duration' },
  { name: 'incidentName', description: 'Incident name' },
] as const;

export const DEFAULT_NOTICE_TEMPLATES: NoticeTemplates = {
  email: {
    subject: 'Service credit for the {outageStartDate} outage',
    body: 'Hello {customerName},\n\nYour service was interrupted from {outageStart} to {outageEnd} UTC. We are providing a {amount} credit. It will appear on your next invoice.\n\nThank you,\nYour service team',
  },
  sms: {
    body: 'Hello {customerName}: {amount} credit for outage {outageStart} to {outageEnd} UTC, applied to your next invoice.',
  },
};

export function renderNotice(template: string, values: Record<string, string>): string {
  return template.replace(/\{([^{}]+)\}/g, (placeholder, key: string) =>
    Object.hasOwn(values, key) ? values[key]! : placeholder,
  );
}

export function draftNotices(
  context: IncidentContext,
  result: CreditResult,
  templates: NoticeTemplates = DEFAULT_NOTICE_TEMPLATES,
): Notice[] {
  const accounts = new Map(context.accounts.map((account) => [account.id, account]));
  const start = Date.parse(result.computedForWindow.startedAt);
  const end = Date.parse(result.computedForWindow.endedAt);
  const year = (ms: number) => new Date(ms).getUTCFullYear();
  const dateTime = (ms: number) =>
    `${formatDay(ms)}, ${year(ms)} at ${formatDateTime(ms).split(' ').at(-1)}`;
  const window = `${dateTime(start)} to ${dateTime(end)} UTC`;

  return result.accounts.flatMap((credit): Notice[] => {
    const lines = payableLines(credit.lines);
    if (lines.length === 0) return [];
    const account = accounts.get(credit.accountId);
    if (!account) {
      return [
        {
          accountId: credit.accountId,
          channel: 'skipped',
          skipReason: 'no-contact-point',
          body: '',
        },
      ];
    }

    const { communicationPreferences: preferences, primaryContact: contact } = account;
    const required = result.policy.noticeRequiredContactSubscription;
    if (
      (required &&
        (!Array.isArray(contact?.communicationTypeSubscriptions) ||
          !contact.communicationTypeSubscriptions.includes(required))) ||
      (!preferences?.email && !preferences?.sms)
    ) {
      return [{ accountId: account.id, channel: 'skipped', skipReason: 'opted-out', body: '' }];
    }
    const email =
      preferences?.email && typeof contact?.email === 'string' && Boolean(contact.email.trim());
    const sms =
      preferences?.sms &&
      typeof contact?.mobilePhone === 'string' &&
      Boolean(contact.mobilePhone.trim());
    if (!email && !sms) {
      return [
        { accountId: account.id, channel: 'skipped', skipReason: 'no-contact-point', body: '' },
      ];
    }

    const totals = new Map<Currency, number>();
    for (const line of lines) {
      totals.set(line.currency, (totals.get(line.currency) ?? 0) + payableCents(line));
    }
    const amount = [...totals]
      .map(([currency, cents]) => `${formatMoney(cents, currency)} ${currency}`)
      .join(' + ');
    const values = {
      customerName: typeof account.displayName === 'string' ? account.displayName : '',
      amount,
      outageStart: dateTime(start),
      outageStartDate: `${formatDay(start)}, ${year(start)}`,
      outageEnd: dateTime(end),
      outageDuration: formatHours((end - start) / 3_600_000),
      incidentName: context.incident.name,
    };
    if (email) {
      return [
        {
          accountId: account.id,
          channel: 'email',
          subject: renderNotice(templates.email.subject, values),
          body: renderNotice(templates.email.body, values),
        },
      ];
    }
    let body = renderNotice(templates.sms.body, values);
    if (body.length > 160) {
      const name = Array.from(values.customerName);
      while (body.length > 160 && name.length > 0) {
        name.pop();
        body = renderNotice(templates.sms.body, { ...values, customerName: name.join('') });
      }
    }
    if (body.length > 160) {
      body = `Service credit for outage ${window}. See your next invoice for the amount.`;
    }
    return [{ accountId: account.id, channel: 'sms', body }];
  });
}
