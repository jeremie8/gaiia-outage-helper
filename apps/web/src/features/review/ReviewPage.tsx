import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { CreditPolicy, IncidentContext } from '@oca/shared';
import { getIncidentContext, getPolicy } from '../../api/client.js';
import { formatMoney } from '../../money.js';
import { ApproveButton } from '../approval/ApproveButton.js';
import { ReviewTable } from './ReviewTable.js';
import { useReviewState } from './useReviewState.js';
import styles from './ReviewPage.module.css';

function Review({ context, policy }: { context: IncidentContext; policy: CreditPolicy }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (context.incident.resolvedAt !== null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, [context.incident.resolvedAt]);
  const {
    result,
    policy: activePolicy,
    includedTotalsByCurrency,
    excludedAccountIds,
    toggleExcluded,
  } = useReviewState(context, policy, now);
  const { startedAt, endedAt, provisional } = result.computedForWindow;
  const minutes = Math.floor((Date.parse(endedAt) - Date.parse(startedAt)) / 60000);
  const date = (value: string) =>
    new Date(value).toLocaleString(undefined, { timeZone: 'UTC', timeZoneName: 'short' });
  return (
    <>
      <h2>{context.incident.name}</h2>
      <p>
        {date(startedAt)} → {date(endedAt)}
        {provisional && ' (now)'}
      </p>
      <p>
        Duration: {Math.floor(minutes / 60)}h {minutes % 60}m
      </p>
      {provisional && (
        <p className={styles.banner}>Provisional preview: this incident is ongoing.</p>
      )}
      <div className={styles.totals}>
        <strong>Totals</strong>
        {Object.entries(includedTotalsByCurrency).length === 0 ? (
          <span>No credits</span>
        ) : (
          Object.entries(includedTotalsByCurrency).map(([currency, cents]) => (
            <span key={currency}>
              {currency} {formatMoney(cents, currency)}
            </span>
          ))
        )}
      </div>
      <ApproveButton
        context={context}
        policy={activePolicy}
        accounts={result.accounts}
        excludedAccountIds={excludedAccountIds}
        totals={includedTotalsByCurrency}
      />
      <ReviewTable
        accounts={result.accounts}
        context={context}
        excludedAccountIds={excludedAccountIds}
        toggleExcluded={toggleExcluded}
      />
    </>
  );
}

export function ReviewPage({ id }: { id: string }) {
  const context = useQuery({ queryKey: ['context', id], queryFn: () => getIncidentContext(id) });
  const policy = useQuery({ queryKey: ['policy'], queryFn: getPolicy });
  if ((!context.data && context.isError) || (!policy.data && policy.isError))
    return <p role="alert">Could not load review. Please reload the page.</p>;
  if (!context.data || !policy.data) return <p>Loading review…</p>;
  return <Review key={id} context={context.data} policy={policy.data} />;
}
