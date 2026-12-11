# Session 10: Extension seams

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` (sections E1, E2, E3), `PLAN.md` ("Parallel extensions" and its merge-point table), `packages/shared/src/`, `packages/core/src/index.ts`, `apps/api/src/routes/`, `apps/api/src/approval/`, and `apps/web/src/features/review/`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

Three extensions (E1 runs, E2 notices, E3 policy editor) will next be built **in parallel, in separate worktrees, from the commit you produce**. Add every shared wiring point now, so each extension only fills files it owns and the three branches merge without textual conflicts. Behaviour stays exactly the same.

## Do

1. **E1 seam (runs)**
   - `packages/core/src/runs/index.ts`: `applyPriorRuns(result: CreditResult, priorRuns: CreditRun[]): CreditResult` returning `result` unchanged, and `detectIncidentChanges(incident, latestRun | undefined): IncidentChange[]` returning `[]`. Export `IncidentChange` type from here. Re-export from `packages/core/src/index.ts`.
   - `apps/api/src/extensions/runs/store.ts`: `interface RunStore { listForIncident(incidentId): Promise<CreditRun[]>; nextRunNumber(incidentId): Promise<number>; save(run: CreditRun): Promise<void>; get(runId): Promise<CreditRun | undefined> }` and `createNullRunStore()` (empty list, always 1, save is a no-op).
   - `apps/api/src/extensions/runs/index.ts`: `registerRunsExtension(app, { runStore })` Fastify plugin that registers no routes yet; `createRunStore(env)` returning the null store.
   - Wire it: `buildApp` takes `runStore` (default from `createRunStore`); the context route fills `priorRuns` from `runStore.listForIncident`; the approve route uses `applyPriorRuns`, `runStore.nextRunNumber` for the `runRef`, and calls `runStore.save(run)` after notes are written. The web `useReviewState` applies `applyPriorRuns(result, context.priorRuns)`.
   - `apps/web/src/features/runs/RunsPanel.tsx`: `({ context, result }) => null`. Rendered once in `ReviewPage`, above the table.
2. **E2 seam (notices)**
   - `packages/core/src/notices/index.ts`: `draftNotices(context, result): Notice[]` returning `[]`. Re-exported from core.
   - `apps/web/src/features/notices/NoticesPanel.tsx`: `({ context, result, excludedAccountIds }) => null`. Rendered once in `ReviewPage`, below the table.
3. **E3 seam (policy editor)**
   - `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx`: `({ policy, basePolicy, onChange }) => null`, wired to `useReviewState`'s `policy` / `basePolicy` / `setPolicy`. Rendered once in `ReviewPage`, next to the totals bar.
4. `ReviewPage.tsx` must end up with all three panels in place, so no extension edits it.
5. Tests: approval still writes notes with `R1` refs via the null store; `priorRuns` is `[]`; the three panels render nothing; existing tests still pass unchanged.
6. Append a short "Extension ownership" section to `CLAUDE.md` that copies the ownership table from `PLAN.md`.

## Files you may touch

`packages/core/src/runs/**`, `packages/core/src/notices/**`, `packages/core/src/index.ts`, `apps/api/src/extensions/**`, `apps/api/src/app.ts`, `apps/api/src/routes/**`, `apps/api/src/approval/**`, `apps/web/src/features/{runs,notices,policy-editor}/**`, `apps/web/src/features/review/**`, tests, `CLAUDE.md` (append only). Do **not** change `packages/shared` types: if one is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat` shows no change to `packages/shared/`.
- App behaviour in `pnpm dev:mock` is identical to before.

Then stop. Summary, uncertainties, proposed commit message (`refactor: add extension seams for runs, notices and policy editor`). No commit.
