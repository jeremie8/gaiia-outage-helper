import type { CreditResult, Currency, IncidentContext, Notice } from '@oca/shared';
import { payableCents, payableLines } from '../credits/payable.js';
import { formatDateTime, formatDay, formatMoney } from '../format.js';

export function draftNotices(context: IncidentContext, result: CreditResult): Notice[] {
  const accounts = new Map(context.accounts.map((account) => [account.id, account]));
  const start = Date.parse(result.computedForWindow.startedAt);
  const end = Date.parse(result.computedForWindow.endedAt);
  const year = (ms: number) => new Date(ms).getUTCFullYear();
  const dateTime = (ms: number) => `${formatDateTime(ms)}, ${year(ms)}`;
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
    const suffix = `: ${amount} credit for outage ${window}, applied to your next invoice.`;
    if (email) {
      return [
        {
          accountId: account.id,
          channel: 'email',
          subject: `Service credit for the ${formatDay(start)}, ${year(start)} outage`,
          body: `Hello ${account.displayName},\n\nYour service was interrupted from ${window}. We are providing a ${amount} credit. It will appear on your next invoice.\n\nThank you,\nYour service team`,
        },
      ];
    }
    const prefix = 'Hello ';
    const available = 160 - prefix.length - suffix.length;
    if (available < 0) {
      return [
        {
          accountId: account.id,
          channel: 'sms',
          body: `Service credit for outage ${window}. See your next invoice for the amount.`,
        },
      ];
    }
    const name = Array.from(typeof account.displayName === 'string' ? account.displayName : '');
    let shortened = '';
    for (const char of name) {
      if (shortened.length + char.length > available) break;
      shortened += char;
    }
    return [{ accountId: account.id, channel: 'sms', body: `${prefix}${shortened}${suffix}` }];
  });
}
