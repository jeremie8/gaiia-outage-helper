# Session 04: gaiia client and data sources

Outage Credit Assistant POC. Read `CLAUDE.md`, then all of `docs/api-notes.md` (pagination limits, rate limits, error shapes, field locations), then `packages/shared/src/domain.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A typed, tested gaiia client in `apps/api` and a `DataSource` interface with a live (gaiia) and a mock (fixtures) implementation. No routes yet.

## Do

1. `apps/api/src/gaiia/operations/*.graphql`: `ListIncidents`, `IncidentWithImpactedAccounts`, `AccountForCredit` (see the example in api-notes), `AccountNotes`, `CreateNote`. Run `pnpm codegen`. Remove the `Ping` placeholder.
2. `apps/api/src/gaiia/client.ts`: `createGaiiaClient({ apiKey, endpoint, fetch })` → `request(document, variables)`.
   - Sends `X-Gaiia-Api-Key`. Never includes the key in thrown errors or logs.
   - On `RATE_LIMITED` (GraphQL error extension), waits until `extensions.retryAt` (cap 30s) and retries once. No blind retries on other errors.
   - Throws a typed `GaiiaError { code, message, httpStatus }` for top-level GraphQL errors (`EXCESSIVE_PAGINATION` arrives as HTTP 500 — don't treat it as transient).
3. `apps/api/src/gaiia/paginate.ts`: generic helper looping `first`/`after` until `hasNextPage` is false. Respect the per-field max (250 top level, 100 for `Account.billingSubscriptions`).
4. `apps/api/src/gaiia/mappers.ts`: generated types → `@oca/shared` domain types. Parse the result through the shared Zod schemas (no `as` casts).
5. `apps/api/src/datasource/types.ts`:
   ```ts
   interface DataSource {
     listIncidents(): Promise<IncidentSummary[]>;
     getIncidentContext(incidentId: string): Promise<IncidentContext>;
     listAccountNotes(accountId: string): Promise<{ id: string; content: string }[]>;
     createAccountNote(accountId: string, html: string): Promise<{ id: string }>;
   }
   ```
   - `live.ts`: implements it with the client. `getIncidentContext` fetches the incident, all impacted accounts (paginated), then each account's subscriptions; limit concurrency to 4.
   - `mock.ts`: reads `fixtures/*.json` (format: one `incidents.json` with `IncidentSummary[]` and one `context-<incidentId>.json` per incident, plus `notes.json`), validated with Zod. Notes created in mock mode are kept in memory for the process lifetime. If `fixtures/` doesn't exist yet, use a small hand-written fixture under `apps/api/test/fixtures/` for tests and make the mock data source fail with a clear message telling the user to run the seed session.
   - `index.ts`: `createDataSource(env)` picks live or mock (same rule as `/api/health`).
6. Tests with a fake `fetch` (no network): pagination across 3 pages, `RATE_LIMITED` then success, `EXCESSIVE_PAGINATION` surfaces as `GaiiaError`, mapper of a realistic `AccountForCredit` response (use values shaped like the sandbox: Super 500 5799 USD, a Router, a DISCOUNT), API key absent from every error message.

## Files you may touch

`apps/api/src/gaiia/**`, `apps/api/src/datasource/**`, `apps/api/test/**`, `apps/api/codegen.ts`, `apps/api/package.json` (deps only), `pnpm-lock.yaml`. Not `packages/**`, not `fixtures/` (the seed session creates it).

## Acceptance

- `pnpm codegen` produces no diff after your last run.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Optional manual smoke (needs `.env`): a one-off `tsx` call of `live.listIncidents()` lists the two sandbox incidents. Report the result; do not create any data.

Then stop. Summary, uncertainties, proposed commit message (`feat(api): add gaiia client, pagination and data sources`). No commit.
