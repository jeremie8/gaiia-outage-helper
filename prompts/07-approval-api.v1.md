# Session 07: Approval endpoint (CSV + idempotent notes)

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Architecture in one paragraph", "Notes and idempotency", "CSV export"), `packages/shared/src/dto.ts`, `packages/core/src/` (notes, csv, credits), and `apps/api/src/routes/incidents.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

`POST /api/incidents/:id/approve` recomputes credits on the server, checks totals against the client's, writes one note per included account without duplicates, and returns the CSV.

## Do

1. `apps/api/src/routes/approve.ts`:
   - Parse body with the shared schema. Fetch a **fresh** context (bypass cache).
   - Refuse if the incident is not resolved (409 `INCIDENT_NOT_RESOLVED`).
   - `computeCredits(context, policy, now)`, drop `excludedAccountIds`, compare totals by currency with `expectedTotalsByCurrency`; mismatch → 409 `TOTALS_MISMATCH` with server totals.
   - `runNumber = 1` for now; `runRef = runRef(incidentId, 1)`.
   - For each included account with a total > 0: list its notes; if any note content contains `Ref: <runRef>`, status `already-existed`; else `createAccountNote` with `buildNoteHtml`. Concurrency 4. A failure on one account doesn't stop the others; status `failed` with a short message (no stack, no key).
   - Return `{ runRef, csv: buildCsv(...), csvFileName, notes }`.
2. Keep the note-writing loop in its own module (`apps/api/src/approval/write-notes.ts`) so E1 can reuse it with a different `runRef`.
3. Tests with `app.inject` and a fake `DataSource` that records calls:
   - first approval creates N notes; second identical approval creates 0 and reports `already-existed` for all;
   - one account failing → others still created, response lists the failure;
   - excluded accounts get no note and no CSV row;
   - totals mismatch → 409, no note written;
   - ongoing incident → 409;
   - CSV header matches SPEC exactly.
4. Manual live check is **not** part of this session (it writes to the sandbox). The human runs it.

## Files you may touch

`apps/api/src/routes/approve.ts`, `apps/api/src/approval/**`, `apps/api/src/app.ts` (register route), `apps/api/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- In mock mode: two identical `curl -X POST` approvals → second response has every note `already-existed`.

Then stop. Summary, uncertainties, proposed commit message (`feat(api): add approval endpoint with csv export and idempotent notes`). No commit.
