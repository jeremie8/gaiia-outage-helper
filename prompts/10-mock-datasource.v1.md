# Session 10: Mock data source and selection

Outage Credit Assistant POC. Read `CLAUDE.md` ("Test data", "Secrets"), `apps/api/src/datasource/`, `apps/api/src/config.ts` and `packages/shared/src/dto.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Mock mode reads the same shapes from `fixtures/`, and one function picks live or mock.

## Do

1. `apps/api/src/datasource/mock.ts`: reads `fixtures/*.json` (format: one `incidents.json` with `IncidentSummary[]` and one `context-<incidentId>.json` per incident, plus `notes.json`), validated with Zod. Notes created in mock mode are kept in memory for the process lifetime. Unknown incident → same `INCIDENT_NOT_FOUND` error as live.
2. `fixtures/` doesn't exist yet (the seed sessions create it). Use a small hand-written fixture under `apps/api/test/fixtures/` for tests, and make the mock data source fail with a clear message telling the user to run `pnpm seed` when `fixtures/` is missing.
3. `apps/api/src/datasource/index.ts`: `createDataSource(env)` picks live or mock (same rule as `/api/health`: mock if `DATA_SOURCE=mock` or `GAIIA_API_KEY` is unset).
4. Tests: mock lists incidents and returns a context from the test fixture; an invalid fixture fails with the file name and path; a created note is listed afterwards; the missing-folder message; `createDataSource` picks each mode.

## Files you may touch

`apps/api/src/datasource/**`, `apps/api/test/fixtures/**`, colocated tests. Not `packages/**`, not `fixtures/`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add mock data source and data source selection`.
