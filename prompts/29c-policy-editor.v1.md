# Session 29c: E3: policy editor with live preview

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Extension ownership"), `SPEC.md` sections "Policy values", "Where the policy lives" and "E3 — Policy editor with live preview", `packages/shared/src/policy.ts`, `apps/web/src/features/policy-editor/`, `apps/web/src/features/review/useReviewState.ts`.

You run **in parallel** with sessions 29a (runs) and 29b (notices) in other worktrees, all from the same commit. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Edit every policy value in the UI and see per-account credits and totals update immediately, before approving.

Use the building blocks in `apps/web/src/ui/` (Card, Badge, Button, Alert, table helpers) and the existing tokens so the panel matches the rest of the app in light and dark mode. You can't open a browser; the coordinator checks the look with screenshots.

## Do

1. `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx` (+ small components in the same folder): a collapsible "Credit policy" panel with
   - number input for `minimumOutageHours` (0–72, step 0.5), labelled as applying to each subscription's affected time;
   - toggles for `roundUpToWholeDays` and `capAtOneBillingPeriod`;
   - checkbox groups for creditable payment strategies, product types and category types (values from the shared enums);
   - select for the no-billing-period fallback;
   - text input for `noticeRequiredContactSubscription` (empty = none);
   - "Reset to ISP policy" and a "modified" badge when it differs from `basePolicy`.
2. Validate with the shared `CreditPolicy` Zod schema. Invalid input shows an inline error and does **not** call `onChange`; valid changes call `onChange` on every edit (the review recomputes in the browser, no debounce needed at this size). Edits are not saved back to `config/credit-policy.json`.
3. Tests: changing the minimum to 100h makes the review totals drop to 0 (render the panel together with the real `useReviewState` and `ReviewTable` in the test); unchecking `INTERNET_PLAN` zeroes internet lines; invalid value shows an error and keeps the last valid policy; reset restores `basePolicy` (use a base policy different from `DEFAULT_POLICY` in that test).

## Files you may touch

`apps/web/src/features/policy-editor/**` and tests under it. **No new dependencies.** Do not edit `packages/shared`, `useReviewState.ts`, `ReviewPage.tsx` or any API file; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` touches only `apps/web/src/features/policy-editor/`.
- `pnpm dev:mock`: changing the minimum outage hours updates totals instantly; approval sends the edited policy (check the request body in the network tab or a test).

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add policy editor with live credit preview`.
