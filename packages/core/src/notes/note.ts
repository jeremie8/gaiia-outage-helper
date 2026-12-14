import type { AccountCredit, Currency, IncidentContext, Notice } from '@oca/shared';
import { requireStep } from '../credits/explain.js';
import { describePayableLine, payableCents, payableLines } from '../credits/payable.js';
import { parseIso } from '../credits/time.js';
import { formatDateTime, formatHours, formatMoney } from '../format.js';

const HTML_ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);
}

export function runRef(incidentId: string, runNumber: number): string {
  if (!Number.isInteger(runNumber) || runNumber < 1) {
    throw new RangeError(`run number must be a positive integer, got ${runNumber}`);
  }
  return `OC-${incidentId}-R${runNumber}`;
}

/**
 * Note for one account: its payable lines (`deltaCents` when set, else `creditCents`), zero
 * lines omitted. Throws when nothing is payable, since such an account gets no note.
 */
export function buildNoteHtml(
  accountCredit: AccountCredit,
  context: IncidentContext,
  ref: string,
  editedPolicy = false,
  notice?: Notice,
): string {
  const lines = payableLines(accountCredit.lines);
  const [first] = lines;
  if (first === undefined) {
    throw new RangeError(`account ${accountCredit.accountId} has nothing to credit`);
  }

  const totals = new Map<Currency, number>();
  for (const line of lines) {
    totals.set(line.currency, (totals.get(line.currency) ?? 0) + payableCents(line));
  }
  const total = [...totals]
    .map(([currency, cents]) => `${formatMoney(cents, currency)} ${currency}`)
    .join(' + ');

  const outage = requireStep(first, 'outageWindow');
  const hours = formatHours(outage.hours);
  const window = `${formatDateTime(parseIso(outage.startedAt))} → ${formatDateTime(parseIso(outage.endedAt))} UTC, ${outage.provisional ? `${hours} so far` : hours}`;
  const { name, readableId } = context.incident;

  return [
    `<strong>[JV-POC] Outage credit approved: ${total}</strong>`,
    `Incident: ${escapeHtml(name)} (#${readableId}), ${window}.`,
    ...(editedPolicy ? ['Policy edited for this run.'] : []),
    ...lines.map((line) => escapeHtml(describePayableLine(line))),
    ...(notice && notice.channel !== 'skipped'
      ? [
          `Customer notified by ${notice.channel === 'email' ? `email: ${escapeHtml(notice.subject)}` : 'SMS'}`,
          escapeHtml(notice.body).replace(/\r\n|\r|\n/g, '<br>'),
        ]
      : []),
    `To be applied by billing. Ref: ${escapeHtml(ref)}`,
  ]
    .map((content) => `<div>${content}</div>`)
    .join('\n');
}
