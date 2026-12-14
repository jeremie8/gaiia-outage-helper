# Session 33g: Simpler account rows

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/features/review/{ReviewTable.tsx,visualExplanation.ts}`, `apps/web/src/ui/`, `packages/core/src/credits/explain.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The human reviewed the accounts table after 33d. Their verdict was "hard to read". Two problems:
- The "Credited time" column almost always equals the incident duration, so it adds nothing.
- The explanation cell is hard to parse, especially with several plans. Today it mixes an excluded plan's reason with another plan's formula, e.g. `Not in service · $36.99/mo × 3 of 30 days = $3.70 ▸ 3 plans`.

Each row should be readable at a glance. Session 33h runs in parallel and owns `ReviewPage.tsx`, `features/notices/` and `features/approval/`; don't edit them.

Don't add packages.

## Do

1. **Remove the "Credited time" column.** When an account's credited time differs from the incident duration (partial service, rounding), say so in the explanation instead: "credited 1 of 3 days".
2. **Explanation cell, one plan.** Write one short sentence in words, not a formula. Examples:
   - "3 days of $57.99/mo (30-day period)"
   - "Not credited: pending subscription"

   The full step-by-step explanation stays in the hover popover.
3. **Explanation cell, several plans.**
   - The collapsed cell shows a summary only, e.g. "2 plans credited · 1 not credited", with the expand toggle.
   - Expanding shows one sub-row per plan: plan name, its credit, and its one-sentence explanation from item 2.
   - Not-credited plans are muted, and their reason is in plain words ("Equipment isn't credited", "Product type not credited by policy").
   - Don't mix reasons from different plans in one line.
4. **Plans column.** Keep the badges (credited normal, not credited lighter). The `×2` quantity suffix stays.
5. **No layout shift.** Rebalance the column widths now that a column is gone. The explanation column gets the space.
6. **Tests:**
   - no "Credited time" header;
   - a single-plan sentence;
   - "credited 1 of 3 days" appears only when the credited time differs from the incident duration;
   - the multi-plan summary counts;
   - expanded sub-rows show one line per plan;
   - a not-credited reason is in plain words.

## Files you may touch

`apps/web/src/features/review/ReviewTable.tsx`, `apps/web/src/features/review/visualExplanation.ts`, new files under `apps/web/src/features/review/` (not `ReviewPage.tsx` or `useReviewState.ts`), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): simplify account rows and explanations`.
