# Session 18: Approval endpoint

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Architecture in one paragraph", "Notes and idempotency", "CSV export"), `packages/shared/src/dto.ts`, `packages/core/src/` (notes, csv, credits), `apps/api/src/routes/incidents.ts` and `apps/api/src/approval/write-notes.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`POST /api/incidents/:id/approve` recomputes credits on the server, checks totals against the client's, writes one note per included account without duplicates, and returns the CSV.

## Do

1. `apps/api/src/routes/approve.ts`:
   - Parse body with the shared schema. Fetch a **fresh** context (bypass cache).
   - Refuse if the incident is not resolved (409 `INCIDENT_NOT_RESOLVED`).
   - `computeCredits(context, policy, now)`, drop `excludedAccountIds`, compare totals by currency with `expectedTotalsByCurrency`; mismatch → 409 `TOTALS_MISMATCH` with server totals, and no note written.
   - `runNumber = 1` for now; `runRef = runRef(incidentId, 1)`.
   - For each included account with a total > 0, build its note with `buildNoteHtml` and write them all with `write-notes.ts`.
   - Return `{ runRef, csv: buildCsv(...), csvFileName, notes }`, with `csvFileName` = `outage-credits-<incident readableId>-R<run>.csv`.
2. Register the route in `app.ts`. In the app error handler, errors Fastify raises with a 4xx `statusCode` (for example an invalid JSON body) keep that status instead of becoming 502.
3. Tests with `app.inject` and a fake `DataSource` that records calls:
   - first approval creates N notes; second identical approval creates 0 and reports `already-existed` for all;
   - one account failing → others still created, response lists the failure;
   - excluded accounts get no note and no CSV row;
   - totals mismatch → 409, no note written;
   - ongoing incident → 409;
   - CSV header matches SPEC exactly; file name format.
4. Manual live check is **not** part of this session (it writes to the sandbox). The human runs it.

## Files you may touch

`apps/api/src/routes/approve.ts`, `apps/api/src/approval/**`, `apps/api/src/app.ts` (register route), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- In mock mode: two identical `curl -X POST` approvals → second response has every note `already-existed`.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add approval endpoint with csv export`.
