import { useMemo, useState } from 'react';
import { applyPriorRuns, computeCredits, sumTotals } from '@oca/core';
import type { CreditPolicy, IncidentContext, CreditRun } from '@oca/shared';

export function useReviewState(
  context: IncidentContext & { priorRuns?: CreditRun[] },
  initialPolicy: CreditPolicy,
  now: number,
) {
  const [basePolicy] = useState(initialPolicy);
  const [policy, setPolicy] = useState(basePolicy);
  const [excludedIds, setExcludedAccountIds] = useState<string[]>([]);
  const result = useMemo(
    () => applyPriorRuns(computeCredits(context, policy, now), context.priorRuns ?? []),
    [context, policy, now],
  );
  const excludedAccountIds = useMemo(
    () =>
      excludedIds.filter((id) =>
        result.accounts.some(
          (account) =>
            account.accountId === id &&
            Object.values(account.totalsByCurrency).some((cents) => cents > 0),
        ),
      ),
    [excludedIds, result],
  );
  const includedTotalsByCurrency = useMemo(
    () =>
      sumTotals(
        result.accounts.filter((account) => !excludedAccountIds.includes(account.accountId)),
      ),
    [result, excludedAccountIds],
  );
  function toggleExcluded(id: string) {
    setExcludedAccountIds((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    );
  }
  return {
    context,
    basePolicy,
    policy,
    setPolicy,
    excludedAccountIds,
    toggleExcluded,
    result,
    includedTotalsByCurrency,
  };
}
