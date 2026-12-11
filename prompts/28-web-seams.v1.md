# Session 28: Extension seams: web

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` (sections E1, E2, E3), `PLAN.md` ("Parallel extensions" and its merge-point table), `packages/core/src/index.ts` and `apps/web/src/features/review/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The three extensions are built next **in parallel, in separate worktrees, from the commit after this one**. Add every web wiring point now, so each extension only fills folders it owns and `ReviewPage.tsx` never needs editing. Behaviour stays exactly the same.

## Do

1. `useReviewState` applies `applyPriorRuns(result, context.priorRuns)`.
2. `apps/web/src/features/runs/RunsPanel.tsx`: `({ context, result }) => null`. Rendered once in `ReviewPage`, above the table.
3. `apps/web/src/features/notices/NoticesPanel.tsx`: `({ context, result, excludedAccountIds }) => null`. Rendered once in `ReviewPage`, below the table.
4. `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx`: `({ policy, basePolicy, onChange }) => null`, wired to `useReviewState`'s `policy` / `basePolicy` / `setPolicy`. Rendered once in `ReviewPage`, next to the totals bar.
5. `ReviewPage.tsx` must end up with all three panels in place, so no extension edits it.
6. Tests: the three panels render nothing; a context with `priorRuns` shows the delta columns; existing tests still pass unchanged.
7. Append a short "Extension ownership" section to `CLAUDE.md` that copies the ownership table from `PLAN.md`.

## Files you may touch

`apps/web/src/features/{runs,notices,policy-editor}/**`, `apps/web/src/features/review/**`, colocated tests, `CLAUDE.md` (append only). Do **not** change `packages/shared` types: if one is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` shows no change to `packages/shared/`.
- App behaviour in `pnpm dev:mock` is identical to before.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `refactor(web): add extension panels for runs, notices and policy editor`.
