# Session 06: Read API routes

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Architecture in one paragraph", "Where the policy lives"), `packages/shared/src/dto.ts`, and `apps/api/src/datasource/`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

The read endpoints the web app needs: incidents (backed by the `DataSource`) and the ISP's credit policy.

## Do

1. `apps/api/src/app.ts`: `buildApp({ dataSource })` factory (so tests inject a fake), used by `server.ts`. Keep `/api/health`.
2. `apps/api/src/routes/incidents.ts`:
   - `GET /api/incidents` → `IncidentSummary[]`, resolved first, then by `startedAt` desc.
   - `GET /api/incidents/:id/context` → `IncidentContext & { priorRuns: [] }` (E1 fills `priorRuns` later; keep the field so the contract is stable).
   - Validate params and serialize responses with the `@oca/shared` Zod schemas.
3. Per-ISP policy:
   - `config/credit-policy.json`: the full default policy written out, so an ISP sees every key it can change.
   - `apps/api/src/policy/load.ts`: read the file (path overridable with `CREDIT_POLICY_FILE`), parse with `CreditPolicyOverride`, return `mergePolicy(override)`. Missing file → defaults. Invalid file → throw an error naming the file and the bad key; `server.ts` exits with it at startup.
   - `GET /api/policy` → the loaded policy. `buildApp` takes `policy` as an option so tests inject one.
4. Error mapping in one Fastify error handler: unknown incident (`INCIDENT_NOT_FOUND`) → 404 `{ error: "INCIDENT_NOT_FOUND" }`; `GaiiaError` rate limited → 503 with `retryAt`; anything else → 502 `{ error: "UPSTREAM_ERROR" }` with no internal details and never the API key.
5. In-memory cache of incident context per id for 60 seconds, bypassed with `?fresh=1`. Keep it a small module with its own test.
6. Tests with `app.inject` and a fake `DataSource`: ordering, 404, 502 shape, cache hit/bypass, response validates against the shared schema. Policy loader: missing file, valid partial override, invalid key; the committed `config/credit-policy.json` equals `DEFAULT_POLICY`. One test runs against the mock data source and real `fixtures/`.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/**`, `apps/api/src/cache/**`, `apps/api/src/policy/**`, `config/credit-policy.json`, `apps/api/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock` then `curl -s localhost:3001/api/incidents | head` lists the `[JV-POC]` incident; `curl -s localhost:3001/api/incidents/<id>/context` returns accounts and subscriptions; `curl -s localhost:3001/api/policy` returns the policy.

Then stop. Summary, uncertainties, proposed commit message (`feat(api): add incident list and context routes`). No commit.
