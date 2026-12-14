import { useMemo, useState } from 'react';
import {
  applyPriorRuns,
  computeCredits,
  sumTotals,
  draftNotices,
  DEFAULT_NOTICE_TEMPLATES,
} from '@oca/core';
import type {
  CreditPolicy,
  IncidentContext,
  CreditRun,
  Notice,
  NoticeTemplates,
} from '@oca/shared';

export function useReviewState(
  context: IncidentContext & { priorRuns?: CreditRun[] },
  initialPolicy: CreditPolicy,
  now: number,
) {
  const [templates, setTemplates] = useState<NoticeTemplates>(DEFAULT_NOTICE_TEMPLATES);
  const [overrides, setOverrides] = useState<Record<string, Notice>>({});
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
  const notices = useMemo(
    () =>
      draftNotices(context, result, templates)
        .filter((notice) => !excludedAccountIds.includes(notice.accountId))
        .map((notice) =>
          overrides[notice.accountId]?.channel === notice.channel
            ? overrides[notice.accountId]!
            : notice,
        ),
    [context, result, templates, excludedAccountIds, overrides],
  );
  function toggleExcluded(id: string) {
    setExcludedAccountIds((ids) =>
      ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id],
    );
  }
  return {
    context,
    templates,
    setTemplates,
    overrides,
    setOverrides,
    notices,
    basePolicy,
    policy,
    setPolicy,
    excludedAccountIds,
    toggleExcluded,
    result,
    includedTotalsByCurrency,
  };
}
