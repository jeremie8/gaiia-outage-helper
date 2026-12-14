export { describePayableLine } from '../credits/payable.js';
import type { CreditResult, CreditRun, Incident, TotalsByCurrency } from '@oca/shared';

export function applyPriorRuns(result: CreditResult, priorRuns: CreditRun[]): CreditResult {
  if (priorRuns.length === 0) return result;

  const credited = new Map<string, Map<string, number>>();
  for (const run of priorRuns) {
    for (const line of run.lines) {
      if (run.excludedAccountIds.includes(line.accountId)) continue;
      const currencies = credited.get(line.subscriptionId) ?? new Map<string, number>();
      currencies.set(line.currency, (currencies.get(line.currency) ?? 0) + line.creditCents);
      credited.set(line.subscriptionId, currencies);
    }
  }

  const totalsByCurrency: TotalsByCurrency = {};
  const accounts = result.accounts.map((account) => {
    const accountTotals: TotalsByCurrency = {};
    const lines = account.lines.map((line) => {
      const previouslyCreditedCents = credited.get(line.subscriptionId)?.get(line.currency) ?? 0;
      const deltaCents = Math.max(0, line.creditCents - previouslyCreditedCents);
      if (line.currency !== 'UNKNOWN') {
        accountTotals[line.currency] = (accountTotals[line.currency] ?? 0) + deltaCents;
        totalsByCurrency[line.currency] = (totalsByCurrency[line.currency] ?? 0) + deltaCents;
      }
      return { ...line, previouslyCreditedCents, deltaCents };
    });
    return { ...account, lines, totalsByCurrency: accountTotals };
  });
  return { ...result, accounts, totalsByCurrency };
}

export type IncidentChange =
  | { kind: 'startedAt' | 'resolvedAt'; oldValue: string | null; newValue: string | null }
  | { kind: 'accountAdded'; oldValue: null; newValue: string }
  | { kind: 'accountRemoved'; oldValue: string; newValue: null };

export function detectIncidentChanges(
  incident: Incident,
  latestRun: CreditRun | undefined,
): IncidentChange[] {
  if (!latestRun) return [];
  const previous = latestRun.incidentSnapshot;
  const changes: IncidentChange[] = [];
  if (Date.parse(previous.startedAt) !== Date.parse(incident.startedAt)) {
    changes.push({ kind: 'startedAt', oldValue: previous.startedAt, newValue: incident.startedAt });
  }
  if (
    incident.resolvedAt === null ||
    Date.parse(previous.resolvedAt) !== Date.parse(incident.resolvedAt)
  ) {
    changes.push({
      kind: 'resolvedAt',
      oldValue: previous.resolvedAt,
      newValue: incident.resolvedAt,
    });
  }
  const oldAccounts = new Set(previous.impactedAccountIds);
  const newAccounts = new Set(incident.impactedAccountIds);
  for (const id of newAccounts) {
    if (!oldAccounts.has(id)) changes.push({ kind: 'accountAdded', oldValue: null, newValue: id });
  }
  for (const id of oldAccounts) {
    if (!newAccounts.has(id))
      changes.push({ kind: 'accountRemoved', oldValue: id, newValue: null });
  }
  return changes;
}
