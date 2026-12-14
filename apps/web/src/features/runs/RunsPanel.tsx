import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { detectIncidentChanges, formatMoney } from '@oca/core';
import { currencyEnum } from '@oca/shared';
import type {
  CreditResult,
  CreditRun,
  IncidentContextResponse,
  TotalsByCurrency,
} from '@oca/shared';
import { Alert, Badge, Button, Card, Spinner } from '../../ui/index.js';
import { getRun } from './runs-api.js';

function totals(values: TotalsByCurrency) {
  return (
    Object.entries(values)
      .map(([currency, cents]) => `${formatMoney(cents, currencyEnum.parse(currency))} ${currency}`)
      .join(', ') || 'No credit'
  );
}

function RunDetail({ id }: { id: string }) {
  const query = useQuery({ queryKey: ['run', id], queryFn: () => getRun(id) });
  if (query.isPending) return <Spinner>Loading run…</Spinner>;
  if (query.isError) return <Alert variant="danger">Could not load this run.</Alert>;
  const run = query.data;
  return (
    <div className="space-y-3 border-t border-border p-5 text-sm">
      <h4 className="font-semibold">Run {run.runNumber} details</h4>
      <p>
        {run.incidentSnapshot.name}: {run.incidentSnapshot.startedAt} →{' '}
        {run.incidentSnapshot.resolvedAt}
      </p>
      <p>Impacted accounts: {run.incidentSnapshot.impactedAccountIds.join(', ') || 'None'}</p>
      <p>Excluded accounts: {run.excludedAccountIds.join(', ') || 'None'}</p>
      <details>
        <summary className="cursor-pointer font-medium">Policy</summary>
        <pre className="overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(run.policy, null, 2)}
        </pre>
      </details>
      <h5 className="font-semibold">Credit lines</h5>
      {run.lines.length === 0 ? (
        <p>No lines.</p>
      ) : (
        <ul className="space-y-2">
          {run.lines.map((line, i) => (
            <li key={`${line.subscriptionId}-${i}`} className="rounded-lg bg-surface-muted p-3">
              <p>
                {line.accountId} / {line.subscriptionId}
                {run.excludedAccountIds.includes(line.accountId) ? ' (excluded)' : ''}:{' '}
                {formatMoney(line.creditCents, line.currency)} {line.currency}
              </p>
              <p>{line.explanation}</p>
            </li>
          ))}
        </ul>
      )}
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
                            {run.approvedAt} · {totals(run.totals)}
                          </span>
                        </p>
                        <p className="text-sm text-text-muted">{policySummary(run)}</p>
                      </div>
                      <Button onClick={() => setSelected(selected === run.id ? null : run.id)}>
                        {selected === run.id ? 'Close' : 'View run'}
                      </Button>
                    </div>
                    {selected === run.id && <RunDetail id={run.id} />}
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
