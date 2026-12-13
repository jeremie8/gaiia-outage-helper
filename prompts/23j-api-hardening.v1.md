# Session 23j: API hardening: tolerant data, clearer errors, policy edits recorded

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Tolerate unexpected data" and "Secrets"), `SPEC.md` ("Notes and idempotency", "CSV export"), `docs/api-notes.md`, `packages/shared/src/dto.ts`, `apps/api/src/` and `packages/core/src/{notes,csv}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Decisions the human made after reviewing the first build: unexpected gaiia data never fails a whole page, errors say what happened without leaking secrets, and an approval with an edited policy is recorded as such.

Don't add packages. `pnpm codegen` works offline.

## Do

1. **No cast on gaiia responses.** `apps/api/src/gaiia/client.ts`: `request` returns `unknown` data (or takes a parser); each operation's result is parsed at the call site with a small Zod schema or the mapper, instead of `z.custom<TResult>()`. Keep the generated types for building queries.
2. **A deleted or unreadable impacted account doesn't fail the incident.** The live mapper (and the mock data source, which must behave the same) drops it and records a warning. Add `warnings: { code: string; message: string }[]` (default `[]`) to the shared incident context DTO. One bad incident in the incident list is skipped with a warning in mock mode too, as live already does.
3. The review page shows context warnings as one warning `Alert` under the header ("1 impacted account couldn't be read and was left out").
4. **Incident list cost.** Ask for `impactedAccounts { totalCount }` in the list operation instead of one extra query per incident; regenerate types.
5. **Errors.** The app error handler logs `error.name` and, for `GaiiaError`, its code (never the message or the key) before answering 502. Note failures in `write-notes.ts` map known gaiia codes to short messages ("Rate limited, retry later", "Account not found") and keep the generic message otherwise.
6. **Approve response** is parsed with the shared response schema before sending, like the other routes.
7. **Edited policy.** The approve route compares the posted policy with the server's loaded policy. If they differ, the note gets one extra line "Policy edited for this run." and the CSV `explanation` column of each row starts with "[edited policy] ". Add an optional flag to `buildNoteHtml`/`buildCsv` for this; default output is unchanged.
8. Tests: a context with one missing account returns the others plus a warning; mock and live agree on a bad incident; the list query reads `totalCount`; logs never contain the key (inject an error whose message contains it); note error messages per code; the approve response validates; edited policy changes the note and CSV, unedited doesn't.

## Files you may touch

`packages/shared/src/dto.ts`, `packages/core/src/{notes,csv}/**`, `apps/api/src/**` (including `gaiia/operations/**` and `gaiia/generated/**`), `apps/web/src/features/review/ReviewPage.tsx` (the warnings alert only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rn "z.custom" apps/api/src` returns nothing.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `fix(api): tolerate bad gaiia data, clarify errors, record policy edits`.
