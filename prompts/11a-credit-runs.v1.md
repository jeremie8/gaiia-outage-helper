# Session 11a (E1): Credit runs and recalculation

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Extension ownership"), `SPEC.md` section "E1 — Credit runs and recalculation" and "Decisions" item 10, `packages/core/src/runs/`, `apps/api/src/extensions/runs/`, `apps/web/src/features/runs/`.

You run **in parallel** with sessions 11b (notices) and 11c (policy editor) in other worktrees. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

Every approval is saved as a credit run. When the incident changes after a run, the app shows what changed and credits only the difference still owed. Past runs are viewable.

## Do

1. `packages/core/src/runs/`: implement `applyPriorRuns` (fills `previouslyCreditedCents` and `deltaCents` per line; `deltaCents = max(0, creditCents − previously credited for that subscription)`; account and currency totals become delta totals; over-credit is kept as information on the line) and `detectIncidentChanges` (window start/end moved, accounts added/removed, each with old and new values). Exhaustive tests, including: `resolvedAt` moved 1 day later → delta equals exactly the extra days; incident shortened → delta 0 and over-credit reported; account added → full amount; account excluded in run 1 → full amount in run 2; three successive runs.
2. `apps/api/src/extensions/runs/`:
   - `sqlite-store.ts`: `RunStore` on `node:sqlite` (`DatabaseSync`), file from `RUNS_DB_PATH` (default `data/credit-runs.sqlite`, create the folder). Tables `credit_runs` and `credit_run_lines`; a run and its lines are written in one transaction. Schema created on startup with `CREATE TABLE IF NOT EXISTS`. Rows parsed with the shared Zod schemas on read.
   - `createRunStore(env)` returns the SQLite store (tests use `:memory:`).
   - Routes in `registerRunsExtension`: `GET /api/incidents/:id/runs` → `CreditRunSummary[]`, `GET /api/runs/:runId` → `CreditRun`.
   - Tests: store round-trip, transaction rollback on a failing line insert, `nextRunNumber`, routes via `app.inject`, and an approval → change window in the fake data source → approval again flow producing `R2` notes with only the delta.
3. `apps/web/src/features/runs/`: `RunsPanel` shows a change banner (from `detectIncidentChanges(context.incident, latest run)`) with old → new values, and a collapsible list of past runs (number, date, total, policy summary). Clicking a run opens a read-only view of its lines. Add the fetchers it needs **inside this folder** (`runs-api.ts`), not in the shared client.
4. Tests for the panel: no runs → renders nothing; changed window → banner text; run list → opens a run.

## Files you may touch

`packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**`, and tests under those folders. **No new dependencies.** Do not edit `packages/shared`, `ReviewPage.tsx`, `ReviewTable.tsx`, the approve route or `app.ts`; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat` touches only the folders above.
- `pnpm dev:mock`: approve, edit `fixtures/context-<id>.json` locally to push `resolvedAt` one day later (revert after), reload with `?fresh=1` → banner + delta column; approve → `R2` notes. Report what you saw.

Then stop. Summary, uncertainties, proposed commit message (`feat(runs): persist credit runs and credit only deltas on recalculation`). No commit.
