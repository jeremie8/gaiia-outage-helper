import { useMemo, useState } from 'react';
import { computeCredits } from '@oca/core';
import type { CreditPolicy, IncidentContext, TotalsByCurrency } from '@oca/shared';

export function useReviewState(context: IncidentContext, initialPolicy: CreditPolicy, now: number) {
  const [basePolicy] = useState(initialPolicy);
  const [policy, setPolicy] = useState(basePolicy);
  const [excludedIds, setExcludedAccountIds] = useState<string[]>([]);
  const result = useMemo(() => computeCredits(context, policy, now), [context, policy, now]);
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
  const includedTotalsByCurrency = useMemo(() => {
    const totals: TotalsByCurrency = {};
    for (const account of result.accounts) {
      if (excludedAccountIds.includes(account.accountId)) continue;
      for (const [currency, cents] of Object.entries(account.totalsByCurrency)) {
        const key = currency as keyof TotalsByCurrency;
        totals[key] = (totals[key] ?? 0) + cents;
      }
    }
    return totals;
  }, [result, excludedAccountIds]);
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
