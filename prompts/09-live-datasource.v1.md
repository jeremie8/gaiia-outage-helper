# Session 09: gaiia mappers and live data source

Outage Credit Assistant POC. Read `CLAUDE.md`, `docs/api-notes.md`, `packages/shared/src/domain.ts` and `packages/shared/src/dto.ts`, and `apps/api/src/gaiia/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Map gaiia responses to `@oca/shared` domain types and read them through a `DataSource` interface. This session adds the live (gaiia) implementation; the mock comes next.

## Do

1. `apps/api/src/gaiia/mappers.ts`: generated types → `@oca/shared` domain types. Parse the result through the shared Zod schemas (no `as` casts). Unknown enum strings must not fail the mapper; they go through the schemas' `'UNKNOWN'` / `'OTHER'` fallback. The mapper also does the cross-field checks the schemas don't: a subscription whose account isn't in the incident's accounts, `resolvedAt` before `startedAt`, status `RESOLVED` with no `resolvedAt`. Decide per case whether to drop the record or fail with an error that names the record and the problem; list the decisions in your summary.
2. `apps/api/src/datasource/types.ts`:
   ```ts
   interface DataSource {
     listIncidents(): Promise<IncidentSummary[]>;
     getIncidentContext(incidentId: string): Promise<IncidentContext>;
     listAccountNotes(accountId: string): Promise<{ id: string; content: string }[]>;
     createAccountNote(accountId: string, html: string): Promise<{ id: string }>;
   }
   ```
3. `apps/api/src/datasource/live.ts`: implements it with the client. `getIncidentContext` fetches the incident, all impacted accounts (paginated), then each account's subscriptions; limit concurrency to 4. An unknown incident throws an error with code `INCIDENT_NOT_FOUND`.
4. Tests with a fake client (no network): mapper of a realistic `AccountForCredit` response (use values shaped like the sandbox: Super 500 5799 USD, a Router, a DISCOUNT); an unknown enum string maps to the fallback; each cross-field check (dropped or failing, as decided); `getIncidentContext` paginates impacted accounts and never runs more than 4 account fetches at once; unknown incident; notes list and create.

## Files you may touch

`apps/api/src/gaiia/mappers.ts`, `apps/api/src/datasource/**`, colocated tests. Not `packages/**`, not `fixtures/`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Optional manual smoke (needs `.env`): a one-off `tsx` call of `live.listIncidents()` lists the two sandbox incidents. Report the result; do not create any data.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add gaiia mappers and live data source`.
