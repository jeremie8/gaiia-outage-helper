# Session 29a: E1: credit runs and recalculation

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Extension ownership"), `SPEC.md` section "E1 — Credit runs and recalculation" and "Decisions" item 10, `packages/core/src/runs/`, `apps/api/src/extensions/runs/`, `apps/web/src/features/runs/`.

You run **in parallel** with sessions 29b (notices) and 29c (policy editor) in other worktrees, all from the same commit. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Every approval is saved as a credit run. When the incident changes after a run, the app shows what changed and credits only the difference still owed. Past runs are viewable.

Use the building blocks in `apps/web/src/ui/` (Card, Badge, Button, Alert, table helpers) and the existing tokens so the panel matches the rest of the app in light and dark mode. You can't open a browser; the coordinator checks the look with screenshots.

## Do

1. `createRunStore(env)` returns the SQLite store, file from `RUNS_DB_PATH` (default `data/credit-runs.sqlite`, create the folder).
2. Flow test under `apps/api/src/extensions/runs/`: `buildApp` with a fake data source and an SQLite `:memory:` store; approval → change the window in the fake data source → approval again produces `R2` notes with only the delta.
3. `apps/web/src/features/runs/`: `RunsPanel` shows a change banner (from `detectIncidentChanges(context.incident, latest run)`) with old → new values, and a collapsible list of past runs (number, date, total, policy summary). Clicking a run opens a read-only view of it (snapshot, policy, lines, totals). Add the fetchers it needs **inside this folder** (`runs-api.ts`), not in the shared client.
4. Tests for the panel: no runs → renders nothing; changed window → banner text; run list → opens a run.
5. Two leftovers from earlier sessions: the SQLite store skips a stored run it can't parse (log it, keep the others) instead of failing the whole list; and the "Already credited $X; this run adds $Y." text built in `apps/api/src/routes/approve.ts` moves to `@oca/core` (export the existing helper or add one) so notes, CSV and saved runs word it the same way.

## Files you may touch

`packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**`, `apps/api/src/routes/approve.ts` (only to call the moved delta-text helper from item 5), and tests under those folders. **No new dependencies.** Do not edit `packages/shared`, `ReviewPage.tsx`, `ReviewTable.tsx` or `app.ts`; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` touches only the folders above.
- `pnpm dev:mock`: approve, edit `fixtures/context-<id>.json` locally to push `resolvedAt` one day later (revert after), reload with `?fresh=1` → banner + delta column; approve → `R2` notes. Report what you saw.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(runs): persist credit runs and show run history`.
