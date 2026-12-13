# Session 27: Extension seams: API

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` (sections E1, E2, E3), `PLAN.md` ("Parallel extensions" and its merge-point table), `packages/core/src/runs/`, `apps/api/src/extensions/runs/`, `apps/api/src/routes/` and `apps/api/src/approval/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Three extensions (E1 runs, E2 notices, E3 policy editor) will be built **in parallel, in separate worktrees**, from `main` after session 28. Add every API wiring point now, so E1 only fills files it owns and the branches merge without textual conflicts. Behaviour stays exactly the same.

## Do

1. `buildApp` takes `runStore` (default from `createRunStore(env)`, the null store) and registers `registerRunsExtension`.
2. The context route fills `priorRuns` from `runStore.listForIncident`, **after** the 60-second context cache (the cache keeps only the gaiia context), so a run saved a moment ago shows up on the next load. If reading runs fails, log it and return `priorRuns: []` rather than failing the page (see "Tolerate unexpected data" in `AGENTS.md`).
3. The approve route applies `applyPriorRuns(result, priorRuns)` before the totals check, takes the run number from `runStore.nextRunNumber` for the `runRef` and the CSV file name, and calls `runStore.save(run)` after notes are written. The saved run follows SPEC.md E1: incident snapshot, the exact policy used, lines, excluded account ids, totals.
4. Tests: approval still writes notes with `R1` refs via the null store; `priorRuns` is `[]`; with an in-memory fake `RunStore` holding one run, a second approval uses `R2`, credits only the delta, and `save` receives the run; the run routes answer through `buildApp`; existing tests still pass unchanged.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/**`, `apps/api/src/approval/**`, colocated tests. Do **not** change `packages/shared` types: if one is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` shows no change to `packages/shared/`.
- App behaviour in `pnpm dev:mock` is identical to before.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `refactor(api): wire run store into context and approval routes`.
