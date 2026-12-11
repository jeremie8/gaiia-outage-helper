# Session 08: gaiia GraphQL client

Outage Credit Assistant POC. Read `CLAUDE.md`, then all of `docs/api-notes.md` (pagination limits, rate limits, error shapes, field locations).

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

A typed, tested gaiia client in `apps/api`. No mappers, data sources or routes yet.

## Do

1. `apps/api/src/gaiia/operations/*.graphql`: `ListIncidents`, `IncidentWithImpactedAccounts`, `AccountForCredit` (see the example in api-notes), `AccountNotes`, `CreateNote`. Run `pnpm codegen`. Remove the `Ping` placeholder.
2. `apps/api/src/gaiia/client.ts`: `createGaiiaClient({ apiKey, endpoint, fetch })` → `request(document, variables)`.
   - Sends `X-Gaiia-Api-Key`. Never includes the key in thrown errors or logs.
   - On `RATE_LIMITED` (GraphQL error extension), waits until `extensions.retryAt` (cap 30s) and retries once. No blind retries on other errors.
   - Throws a typed `GaiiaError { code, message, httpStatus }` for top-level GraphQL errors (`EXCESSIVE_PAGINATION` arrives as HTTP 500 — don't treat it as transient).
3. `apps/api/src/gaiia/paginate.ts`: generic helper looping `first`/`after` until `hasNextPage` is false. Respect the per-field max (250 top level, 100 for `Account.billingSubscriptions`).
4. Tests with a fake `fetch` (no network): pagination across 3 pages, `RATE_LIMITED` then success, `EXCESSIVE_PAGINATION` surfaces as `GaiiaError`, API key absent from every error message.

## Files you may touch

`apps/api/src/gaiia/client.ts`, `apps/api/src/gaiia/paginate.ts`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, colocated tests, `apps/api/codegen.ts`, `apps/api/package.json` (deps only), `pnpm-lock.yaml`. Not `packages/**`, not `fixtures/`.

## Acceptance

- `pnpm codegen` produces no diff after your last run.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add gaiia graphql client with pagination and rate limits`.
