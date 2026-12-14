# Session 33d: Account rows: hover details, plan and time columns

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/features/review/{ReviewTable.tsx,visualExplanation.ts}`, `apps/web/src/ui/`, and `packages/core/src/runs/` (prior runs and `deltaCents`).

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Most customers have one plan, so expanding every row to see one line is noise, and a column reading "1 plan credited" says nothing. Rows show what matters at a glance, and the details appear on hover. Session 33c (tabs) runs in parallel and owns `ReviewPage.tsx`; don't edit it.

Don't add packages.

## Do

1. **Columns.**
   - Replace the "N plans credited" column with **Plans**: the plan names as badges. Credited plans use the normal badge and non-credited ones the lighter one, as today. With more than 3 plans, show 2 and "+N".
   - Add a **Credited time** column, e.g. "2 days" or "5 h". When lines differ, show the range ("1–2 days"). Show "—" when nothing was credited.
2. **Hover details.**
   - The explanation cell shows the short visual summary.
   - Hovering or focusing it opens a popover with the full explanation (`explainLine`, warnings included).
   - Build a small accessible `Popover`/`Tooltip` in `apps/web/src/ui/`. It opens on hover and keyboard focus, closes on Escape, and is linked with `aria-describedby`.
3. **Expand only when useful.**
   - Only accounts with 2 or more subscriptions are expandable.
   - The toggle (a chevron with "N plans") sits in the explanation cell, not on the account name.
   - Single-plan rows have no toggle.
   - No layout shift when expanding: columns keep their widths (a fixed table layout or set widths).
4. **Already credited** (found by the coordinator).
   - When prior runs already cover an account, the row reads "Already credited" with the amount paid in earlier runs. It does not say "No plans credited · No credit owed".
   - The totals strip counts these accounts in their own "Already credited" group, so they aren't mixed with "No credit owed".
   - The totals strip is in `ReviewTable.tsx` or the review folder. If it's in `ReviewPage.tsx`, ask in your summary instead of editing it.
5. **Tests:**
   - single-plan rows have no toggle; multi-plan rows expand from the explanation cell;
   - the popover shows the full explanation on focus and closes on Escape;
   - the credited-time range;
   - the badges overflow to "+N";
   - an account covered by prior runs reads "Already credited" and is counted in its own group.

## Files you may touch

`apps/web/src/features/review/ReviewTable.tsx`, `apps/web/src/features/review/visualExplanation.ts`, new files under `apps/web/src/features/review/` (not `ReviewPage.tsx` or `useReviewState.ts`), `apps/web/src/ui/**` (new files only; 33c may add others), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): show plans and credited time with hover details`.
