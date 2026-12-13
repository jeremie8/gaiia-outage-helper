import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CreditPolicy, IncidentContextResponse } from '@oca/shared';
import { getIncidentContext, getPolicy } from '../../api/client.js';
import { ApproveButton } from '../approval/ApproveButton.js';
import { RunsPanel } from '../runs/RunsPanel.js';
import { NoticesPanel } from '../notices/NoticesPanel.js';
import { PolicyEditorPanel } from '../policy-editor/PolicyEditorPanel.js';
import { ReviewTable } from './ReviewTable.js';
import { useReviewState } from './useReviewState.js';
import { Alert, Badge, Card, Spinner } from '../../ui/index.js';
import { formatDateWithoutTimezone, formatDuration } from '../../dateTime.js';

function BackLink({ onBack }: { onBack?: () => void }) {
  return (
    <a
      href={window.location.pathname}
      className="text-sm font-medium text-text-muted hover:underline"
      onClick={(event) => {
        if (
          onBack &&
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          !event.altKey &&
          event.button === 0
        ) {
          event.preventDefault();
          onBack();
        }
      }}
    >
      ← Back to incidents
    </a>
  );
}

function Review({
  context,
  policy,
  onBack,
}: {
  context: IncidentContextResponse;
  policy: CreditPolicy;
  onBack?: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (context.incident.resolvedAt !== null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [context.incident.resolvedAt]);
  const {
    result,
    policy: activePolicy,
    basePolicy,
    setPolicy,
    includedTotalsByCurrency,
    excludedAccountIds,
    toggleExcluded,
  } = useReviewState(context, policy, now);
  const { startedAt, endedAt, provisional } = result.computedForWindow;
  return (
    <div className="space-y-4">
      <BackLink onBack={onBack} />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">{context.incident.name}</h1>
          <Badge
            variant={
              context.incident.status === 'RESOLVED'
                ? 'success'
                : context.incident.status === 'ONGOING'
                  ? 'warning'
                  : 'neutral'
            }
          >
            {context.incident.status}
          </Badge>
        </div>
        <p className="text-sm text-text-muted">
          {formatDateWithoutTimezone(startedAt)} →{' '}
          {provisional ? 'now' : formatDateWithoutTimezone(endedAt)} UTC (
          <strong>{formatDuration(startedAt, endedAt)}</strong>
          {provisional && ', ongoing'})
        </p>
      </div>
      {context.warnings.length > 0 && (
        <Alert variant="warning">
          {context.warnings.map((warning) => warning.message).join(' ')}
        </Alert>
      )}
      {provisional && (
        <Alert variant="warning">Provisional preview: this incident is ongoing.</Alert>
      )}
      <ApproveButton
        context={context}
        policy={activePolicy}
        accounts={result.accounts}
        excludedAccountIds={excludedAccountIds}
        totals={includedTotalsByCurrency}
      />
      <PolicyEditorPanel policy={activePolicy} basePolicy={basePolicy} onChange={setPolicy} />
      <RunsPanel context={context} result={result} />
      <ReviewTable
        accounts={result.accounts}
        context={context}
        excludedAccountIds={excludedAccountIds}
        toggleExcluded={toggleExcluded}
      />
      <NoticesPanel context={context} result={result} excludedAccountIds={excludedAccountIds} />
    </div>
  );
}

export function ReviewPage({ id, onBack }: { id: string; onBack?: () => void }) {
  const context = useQuery({ queryKey: ['context', id], queryFn: () => getIncidentContext(id) });
  const policy = useQuery({ queryKey: ['policy'], queryFn: getPolicy });
  if ((!context.data && context.isError) || (!policy.data && policy.isError))
    return (
      <div className="space-y-4">
        <BackLink onBack={onBack} />
        <Alert variant="danger">Could not load review. Please reload the page.</Alert>
      </div>
    );
  if (!context.data || !policy.data)
    return (
      <Card>
        <div className="space-y-3 p-5">
          <BackLink onBack={onBack} />
          <Spinner>Loading review…</Spinner>
        </div>
      </Card>
    );
  return <Review key={id} context={context.data} policy={policy.data} onBack={onBack} />;
}
