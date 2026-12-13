# Session 16: Incident read routes

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Architecture in one paragraph"), `packages/shared/src/dto.ts`, `apps/api/src/app.ts` and `apps/api/src/datasource/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The read endpoints the web app needs, backed by the `DataSource`.

## Do

1. `buildApp` also takes `dataSource`; `server.ts` passes `createDataSource(env)`.
2. `apps/api/src/routes/incidents.ts`:
   - `GET /api/incidents` → `IncidentSummary[]`, resolved first, then by `startedAt` desc.
   - `GET /api/incidents/:id/context` → `IncidentContext & { priorRuns: [] }` (E1 fills `priorRuns` later; keep the field so the contract is stable).
   - Validate params and serialize responses with the `@oca/shared` Zod schemas.
3. Error mapping in one Fastify error handler: unknown incident (`INCIDENT_NOT_FOUND`) → 404 `{ error: "INCIDENT_NOT_FOUND" }`; `GaiiaError` rate limited → 503 with `retryAt`; anything else → 502 `{ error: "UPSTREAM_ERROR" }` with no internal details and never the API key.
4. In-memory cache of incident context per id for 60 seconds, bypassed with `?fresh=1`. Keep it a small module (`apps/api/src/cache/`) with its own test.
5. If the data source can't be created at startup (no key and no `fixtures/`), `server.ts` prints its message and exits 1, with no stack trace.
6. Tests with `app.inject` and a fake `DataSource`: ordering, 404, 503 and 502 shapes, cache hit/bypass, response validates against the shared schema. One test runs against the mock data source and the real `fixtures/`.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/**`, `apps/api/src/cache/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock` then `curl -s localhost:3001/api/incidents | head` lists the `[JV-POC]` incidents; `curl -s localhost:3001/api/incidents/<id>/context` returns accounts and subscriptions.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add incident list and context routes`.
