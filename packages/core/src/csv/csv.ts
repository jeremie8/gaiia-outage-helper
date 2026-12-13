import type { CreditResult, IncidentContext } from '@oca/shared';
import { requireStep } from '../credits/explain.js';
import { describePayableLine, payableCents, payableLines } from '../credits/payable.js';
import { formatAmount } from '../format.js';

const CSV_HEADER = [
  'run_ref',
  'incident_id',
  'incident_name',
  'outage_start_utc',
  'outage_end_utc',
  'account_id',
  'account_readable_id',
  'account_name',
  'subscription_id',
  'product_name',
  'currency',
  'monthly_price',
  'credited_days',
  'period_days',
  'credit_amount',
  'explanation',
] as const;

function csvField(value: string | number, numeric = false): string {
  const text =
    !numeric && typeof value === 'string' && /^[=+\-@\t\r]/.test(value)
      ? `'${value}`
      : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * RFC 4180 CSV (CRLF line ends) with one row per payable line: `deltaCents` when set, else
 * `creditCents`; zero lines are omitted. With a delta, `credit_amount` is the delta while
 * `monthly_price`, `credited_days` and `period_days` stay those of the full credit.
 *
 * Exclusion is the caller's job: pass a result whose `accounts` no longer holds the excluded
 * ones, e.g. `{ ...result, accounts: result.accounts.filter((a) => !excluded.has(a.accountId)) }`.
 */
export function buildCsv(
  result: CreditResult,
  context: IncidentContext,
  ref: string,
  editedPolicy = false,
): string {
  const accounts = new Map(context.accounts.map((account) => [account.id, account]));
  const rows = result.accounts.flatMap((accountCredit) => {
    const lines = payableLines(accountCredit.lines);
    if (lines.length === 0) return [];
    const account = accounts.get(accountCredit.accountId);
    if (account === undefined) {
      throw new RangeError(`account ${accountCredit.accountId} is missing from the context`);
    }
    return lines.map((line) => {
      const outage = requireStep(line, 'outageWindow');
      return [
        ref,
        context.incident.id,
        context.incident.name,
        outage.startedAt,
        outage.endedAt,
        account.id,
        account.readableId,
        account.displayName,
        line.subscriptionId,
        line.productName,
        line.currency,
        formatAmount(line.monthlyPriceCents),
        line.creditedDays,
        line.periodDays,
        formatAmount(payableCents(line)),
        `${editedPolicy ? '[edited policy] ' : ''}${describePayableLine(line)}`,
      ];
    });
  });
  return [CSV_HEADER, ...rows]
    .map(
      (row) =>
        `${row.map((value, index) => csvField(value, row !== CSV_HEADER && (index === 11 || index === 14))).join(',')}\r\n`,
    )
    .join('');
}
