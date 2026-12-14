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

const emptyOverrides: Record<string, Notice> = {};

export function useReviewState(
  context: IncidentContext & { priorRuns?: CreditRun[] },
  policy: CreditPolicy,
  now: number,
) {
  const [templates, setTemplates] = useState<NoticeTemplates>(DEFAULT_NOTICE_TEMPLATES);
  const [savedOverrides, setSavedOverrides] = useState<{
    key: string;
    values: Record<string, Notice>;
  }>();
  const [excludedIds, setExcludedAccountIds] = useState<string[]>([]);
  const result = useMemo(
    () => applyPriorRuns(computeCredits(context, policy, now), context.priorRuns ?? []),
    [context, policy, now],
  );
  const key = JSON.stringify({
    accounts: result.accounts.map((account) => ({
      accountId: account.accountId,
      totals: account.totalsByCurrency,
      lines: account.lines.map((line) => [line.subscriptionId, line.deltaCents]),
    })),
    contactRule: policy.noticeRequiredContactSubscription,
    incident: context.incident,
    contacts: context.accounts,
  });
  if (savedOverrides && savedOverrides.key !== key) setSavedOverrides(undefined);
  const overrides = savedOverrides?.key === key ? savedOverrides.values : emptyOverrides;
  const setOverrides: React.Dispatch<React.SetStateAction<Record<string, Notice>>> = (update) => {
    setSavedOverrides((previous) => {
      const values = previous?.key === key ? previous.values : {};
      return { key, values: typeof update === 'function' ? update(values) : update };
    });
  };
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
    excludedAccountIds,
    toggleExcluded,
    result,
    includedTotalsByCurrency,
  };
}
