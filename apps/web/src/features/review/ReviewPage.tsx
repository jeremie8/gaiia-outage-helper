import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CreditPolicy, IncidentContextResponse } from '@oca/shared';
import { getIncidentContext, getPolicySettings, policyKey } from '../../api/client.js';
import { ApproveButton } from '../approval/ApproveButton.js';
import { RunsPanel } from '../runs/RunsPanel.js';
import { NoticesPanel } from '../notices/NoticesPanel.js';
import { PolicySettings } from '../policy-editor/PolicyEditorPanel.js';
import { ReviewTable } from './ReviewTable.js';
import { useReviewState } from './useReviewState.js';
import { Alert, Badge, Card, Loading, Skeleton } from '../../ui/index.js';
import { Tabs } from '../../ui/Tabs.js';
import { Button } from '../../ui/index.js';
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
  source,
}: {
  context: IncidentContextResponse;
  policy: CreditPolicy;
  source: string;
  onBack?: () => void;
}) {
  const [tab, setTab] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (context.incident.resolvedAt !== null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [context.incident.resolvedAt]);
  const {
    result,
    templates,
    setTemplates,
    overrides,
    setOverrides,
    notices,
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
          <div className="ml-auto">
            <RunsPanel context={context} result={result} />
          </div>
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
      <RunsPanel context={context} result={result} mode="changes" />
      <style>{`@keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }`}</style>
      <ApproveButton
        context={context}
        policy={policy}
        accounts={result.accounts}
        excludedAccountIds={excludedAccountIds}
        totals={includedTotalsByCurrency}
        notices={notices}
        summaryBadge={source === 'incident' && <Badge variant="info">Custom policy</Badge>}
        summaryAction={
          <PolicySettings id={context.incident.id} source={source} showBadge={false} />
        }
        alternateAction={
          tab === 0 ? (
            <Button
              variant="primary"
              onClick={() => {
                setTab(1);
                document.getElementById('review-tab-1')?.focus();
              }}
            >
              Next: review notices
            </Button>
          ) : undefined
        }
        renderContent={(approveAction) => (
          <>
            <Tabs
              selected={tab}
              onChange={setTab}
              labels={[
                '1. Accounts',
                <>
                  2. Customer notices{' '}
                  <Badge>
                    {notices.filter((notice) => notice.channel !== 'skipped').length} to notify
                  </Badge>
                </>,
              ]}
            />
            <div
              role="tabpanel"
              id="review-panel-0"
              aria-labelledby="review-tab-0"
              hidden={tab !== 0}
              className="space-y-4 motion-safe:animate-[fadeIn_200ms_ease-out]"
            >
              <ReviewTable
                accounts={result.accounts}
                context={context}
                excludedAccountIds={excludedAccountIds}
                toggleExcluded={toggleExcluded}
              />
              <Button
                variant="primary"
                onClick={() => {
                  setTab(1);
                  document.getElementById('review-tab-1')?.focus();
                }}
              >
                Next: review notices
              </Button>
            </div>
            <div
              role="tabpanel"
              id="review-panel-1"
              aria-labelledby="review-tab-1"
              hidden={tab !== 1}
              className="space-y-4 motion-safe:animate-[fadeIn_200ms_ease-out]"
            >
              {tab === 1 && (
                <NoticesPanel
                  context={context}
                  result={result}
                  notices={notices}
                  templates={templates}
                  setTemplates={setTemplates}
                  overrides={overrides}
                  setOverrides={setOverrides}
                />
              )}
              {tab === 1 && <div className="flex justify-end">{approveAction}</div>}
            </div>
          </>
        )}
      />
    </div>
  );
}

export function ReviewPage({ id, onBack }: { id: string; onBack?: () => void }) {
  const context = useQuery({ queryKey: ['context', id], queryFn: () => getIncidentContext(id) });
  const policy = useQuery({ queryKey: policyKey(id), queryFn: () => getPolicySettings(id) });
  if ((!context.data && context.isError) || policy.isError)
    return (
      <div className="space-y-4">
        <BackLink onBack={onBack} />
        <Alert variant="danger">Could not load review. Please reload the page.</Alert>
      </div>
    );
  if (!context.data || !policy.data)
    return (
      <div className="space-y-4">
        <BackLink onBack={onBack} />
        <Loading label="Loading review…">
          <div className="space-y-6">
            <div className="space-y-3">
              <Skeleton className="h-9 w-2/5" />
              <Skeleton className="h-4 w-64" />
            </div>
            <Card>
              <div className="flex items-center gap-8 p-5">
                <Skeleton className="h-10 w-24" />
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-8 w-20" />
                ))}
                <Skeleton className="ml-auto h-10 w-40" />
              </div>
            </Card>
            <div className="flex gap-6">
              <Skeleton className="h-6 w-24" />
              <Skeleton className="h-6 w-36" />
            </div>
            <Card>
              <div className="h-12 bg-surface-muted" />
              {Array.from({ length: 5 }, (_, i) => (
                <div key={i} className="flex items-center gap-6 border-t border-border px-5 py-5">
                  <Skeleton className="h-4 flex-[2]" />
                  <Skeleton className="h-4 flex-1" />
                  <Skeleton className="h-4 flex-[2]" />
                  <Skeleton className="h-4 flex-[3]" />
                </div>
              ))}
            </Card>
          </div>
        </Loading>
      </div>
    );
  return (
    <Review
      key={id}
      context={context.data}
      policy={policy.data.policy}
      source={policy.data.source}
      onBack={onBack}
    />
  );
}
