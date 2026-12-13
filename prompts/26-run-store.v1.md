# Session 26: E1 groundwork: run store and run routes

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` section "E1 — Credit runs and recalculation" (especially "Persistence"), `packages/shared/src/dto.ts` (`CreditRun`, `CreditRunSummary`) and `apps/api/src/app.ts`. E1's storage lands before the parallel group. It is not wired into the app yet (session 27 does that), and the app keeps using the null store until session 29a switches it on.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Credit runs can be stored in SQLite and read back over HTTP.

## Do

1. `apps/api/src/extensions/runs/store.ts`: `interface RunStore { listForIncident(incidentId): Promise<CreditRun[]>; nextRunNumber(incidentId): Promise<number>; save(run: CreditRun): Promise<void>; get(runId): Promise<CreditRun | undefined> }` and `createNullRunStore()` (empty list, always 1, save is a no-op).
2. `apps/api/src/extensions/runs/sqlite-store.ts`: `RunStore` on `node:sqlite` (`DatabaseSync`), file path passed in (tests use `:memory:`). Tables `credit_runs` and `credit_run_lines`; a run and its lines are written in one transaction. Schema created on startup with `CREATE TABLE IF NOT EXISTS`. Rows parsed with the shared Zod schemas on read.
3. `apps/api/src/extensions/runs/index.ts`: `registerRunsExtension(app, { runStore })` Fastify plugin with routes `GET /api/incidents/:id/runs` → `CreditRunSummary[]` and `GET /api/runs/:runId` → `CreditRun` (404 `RUN_NOT_FOUND` when missing). `createRunStore(env)` returns the null store.
4. Tests under that folder: SQLite round-trip, transaction rollback on a failing line insert, `nextRunNumber`, the null store, routes via `app.inject` on a bare Fastify instance with the SQLite store.

## Files you may touch

`apps/api/src/extensions/runs/**`, colocated tests. **No new dependencies.** Do not edit `packages/shared`; if a type is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(runs): add sqlite run store and run routes`.
