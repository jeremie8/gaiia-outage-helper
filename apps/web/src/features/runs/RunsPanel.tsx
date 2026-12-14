import { Fragment, useState } from 'react';
import { detectIncidentChanges, formatMoney } from '@oca/core';
import { currencyEnum } from '@oca/shared';
import type {
  CreditPolicy,
  CreditResult,
  CreditRun,
  IncidentContextResponse,
  TotalsByCurrency,
} from '@oca/shared';
import { formatDate, formatDuration } from '../../dateTime.js';
import { Alert, Badge, Button, Card } from '../../ui/index.js';
import { Popover } from '../../ui/Popover.js';
import { policyValueLabels } from '../policy-editor/PolicyEditorPanel.js';

function totals(values: TotalsByCurrency) {
  return (
    Object.entries(values)
      .map(([currency, cents]) => `${formatMoney(cents, currencyEnum.parse(currency))} ${currency}`)
      .join(', ') || 'No credit'
  );
}

const PREVIEW_COUNT = 4;

function AccountList({ ids, name }: { ids: string[]; name: (id: string) => string }) {
  const [expanded, setExpanded] = useState(false);
  if (ids.length === 0) return <>None</>;
  return (
    <>
      {(expanded ? ids : ids.slice(0, PREVIEW_COUNT)).map(name).join(', ')}
      {ids.length > PREVIEW_COUNT && (
        <button
          type="button"
          className="ml-2 rounded text-accent hover:underline focus-visible:outline-2 focus-visible:outline-accent"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show fewer' : `+${ids.length - PREVIEW_COUNT} others`}
        </button>
      )}
    </>
  );
}

function list(values: readonly string[]) {
  return values.map((value) => policyValueLabels[value] ?? value).join(', ') || 'None';
}

function PolicyRows({ policy }: { policy: CreditPolicy }) {
  const rows: [string, string][] = [
    ['Minimum affected time', `${policy.minimumOutageHours} hours`],
    ['Round up affected time', policy.roundUpToWholeDays ? 'Yes' : 'No'],
    ['Cap at one billing period', policy.capAtOneBillingPeriod ? 'Yes' : 'No'],
    ['Payment types', list(policy.creditablePaymentStrategies)],
    ['Charge types', list(policy.creditableProductTypes)],
    ['Service categories', list(policy.creditableCategoryTypes)],
    ['Excluded statuses', list(policy.excludedStatuses)],
    [
      'Missing billing period',
      policy.noBillingPeriodFallback === 'calendarMonth' ? 'Calendar month' : 'Fixed 30 days',
    ],
    ['Required contact subscription', policy.noticeRequiredContactSubscription ?? 'None'],
  ];
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
      {rows.map(([label, value]) => (
        <Fragment key={label}>
          <dt className="text-text-muted">{label}</dt>
          <dd>{value}</dd>
        </Fragment>
      ))}
    </dl>
  );
}

function RunDetail({
  run,
  context,
  result,
}: {
  run: CreditRun;
  context: IncidentContextResponse;
  result: CreditResult;
}) {
  const name = (id: string) => {
    const account = context.accounts.find((item) => item.id === id);
    return account ? `${account.displayName} (#${account.readableId})` : id;
  };
  const plans = new Map(
    result.accounts.flatMap((account) =>
      account.lines.map((line) => [line.subscriptionId, line.productName] as const),
    ),
  );
  const byAccount = new Map<string, CreditRun['lines']>();
  run.lines.forEach((line) =>
    byAccount.set(line.accountId, [...(byAccount.get(line.accountId) ?? []), line]),
  );
  const snapshot = run.incidentSnapshot;
  return (
    <div className="mt-4 space-y-4 border-t border-border pt-4 text-sm">
      <p>
        {formatDate(snapshot.startedAt)} → {formatDate(snapshot.resolvedAt)} (
        {formatDuration(snapshot.startedAt, snapshot.resolvedAt)})
      </p>
      <div className="space-y-1">
        <p>
          <span className="text-text-muted">Impacted accounts:</span>{' '}
          <AccountList ids={snapshot.impactedAccountIds} name={name} />
        </p>
        <p>
          <span className="text-text-muted">Excluded accounts:</span>{' '}
          <AccountList ids={run.excludedAccountIds} name={name} />
        </p>
      </div>
      <details>
        <summary className="cursor-pointer font-medium">Policy</summary>
        <div className="mt-2">
          <PolicyRows policy={run.policy} />
        </div>
      </details>
      <div>
        <h5 className="mb-2 font-semibold">Credit lines</h5>
        {run.lines.length === 0 ? (
          <p>No lines.</p>
        ) : (
          <table className="w-full">
            <tbody>
              {[...byAccount].map(([accountId, lines]) =>
                lines.map((line, i) => (
                  <tr
                    key={`${line.subscriptionId}-${i}`}
                    className={`${i === 0 ? 'border-t border-border' : ''} ${line.creditCents === 0 ? '[&>td]:text-text-muted' : ''}`}
                  >
                    <th scope="row" className="py-1.5 pr-3 text-left align-top font-medium">
                      {i === 0 && (
                        <>
                          {name(accountId)}
                          {run.excludedAccountIds.includes(accountId) && ' (excluded)'}
                        </>
                      )}
                    </th>
                    <td className="py-1.5 pr-3 align-top">
                      <Popover details={line.explanation}>
                        {plans.get(line.subscriptionId) ?? line.subscriptionId}
                      </Popover>
                    </td>
                    <td className="py-1.5 text-right align-top tabular-nums">
                      {formatMoney(line.creditCents, line.currency)}
                    </td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        )}
      </div>
      <p className="font-semibold">Total: {totals(run.totals)}</p>
    </div>
  );
}

function policySummary(run: CreditRun) {
  const policy = run.policy;
  return `${policy.minimumOutageHours}h minimum · ${policy.roundUpToWholeDays ? 'Whole days' : 'Partial days'} · ${policy.capAtOneBillingPeriod ? 'Capped at one billing period' : 'No period cap'}`;
}

export function RunsPanel({
  context,
  result,
  mode = 'history',
}: {
  context: IncidentContextResponse;
  result: CreditResult;
  mode?: 'history' | 'changes';
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const runs = [...context.priorRuns].sort((a, b) => b.runNumber - a.runNumber);
  if (runs.length === 0) return null;
  const changes = detectIncidentChanges(context.incident, runs[0]);
  return (
    <div className="space-y-4">
      {mode === 'changes' && changes.length > 0 && (
        <Alert variant="warning">
          <p className="font-semibold">Incident changed since the last run</p>
          <ul>
            {changes.map((change, i) => (
              <li key={i}>
                {change.kind === 'startedAt'
                  ? 'Start'
                  : change.kind === 'resolvedAt'
                    ? 'End'
                    : change.kind === 'accountAdded'
                      ? 'Account added'
                      : 'Account removed'}
                : {change.oldValue ?? '—'} → {change.newValue ?? '—'}
              </li>
            ))}
          </ul>
        </Alert>
      )}
      {mode === 'history' && (
        <details className="relative">
          <summary className="cursor-pointer text-sm font-medium text-accent hover:underline">
            History ({runs.length})
          </summary>
          <div className="absolute right-0 z-20 mt-2 w-[min(90vw,36rem)] max-h-[70vh] overflow-auto shadow-xl">
            <Card>
              <div>
                {runs.map((run) => (
                  <div key={run.id} className="border-t border-border px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-1">
                        <p>
                          <Badge>Run {run.runNumber}</Badge>{' '}
                          <span className="text-sm">
                            {formatDate(run.approvedAt)} · {totals(run.totals)}
                          </span>
                        </p>
                        <p className="text-sm text-text-muted">{policySummary(run)}</p>
                      </div>
                      <Button onClick={() => setSelected(selected === run.id ? null : run.id)}>
                        {selected === run.id ? 'Close' : 'View run'}
                      </Button>
                    </div>
                    {selected === run.id && (
                      <RunDetail run={run} context={context} result={result} />
                    )}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </details>
      )}
    </div>
  );
}
