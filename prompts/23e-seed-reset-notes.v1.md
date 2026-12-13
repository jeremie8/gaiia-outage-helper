# Session 23e: Reset approval notes for repeat testing

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Notes"), `SPEC.md` ("Notes and idempotency"), `packages/core/src/notes/`, `scripts/seed.ts`, `scripts/seed/` and `apps/api/test/seed/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

After approving in live mode, the tester can reset the sandbox so the next approval writes notes again. Today the dedupe check finds the old notes and every re-approval reports "already existed".

You have no network access. Write and test the code against a fake client; the coordinator or the human runs it live.

## Do

1. `pnpm seed --reset-notes`: for every `[JV-POC]` incident the seed manages (incident A and incident B, found the same way the seed finds them), list each impacted account's non-deleted, non-reply notes and delete (`deleteNote`) only the ones this app wrote: content contains both `[JV-POC] Outage credit approved` and `Ref: OC-`. Never delete any other note. Never touch incidents, accounts or subscriptions.
2. Print one line per deleted note (account readable id and the ref) and a final count. Errors from `deleteNote` (`NOT_NOTE_CREATOR`, `NOTE_ALREADY_DELETED`, `NOTE_NOT_FOUND`) are reported per note and don't stop the run; the exit code is 1 if any deletion failed.
3. `--reset-notes` runs alone: it doesn't seed, resolve or check notes. Combining it with `--resolve` or `--check-notes` is an error with a clear message.
4. Keep the selection logic (which notes to delete) a pure function with its own tests, like the other `*-plan.ts` modules.
5. Add the GraphQL operation if one is missing (and regenerate types with `pnpm codegen`, which works offline from `docs/schema.graphql`).
6. Tests with a fake client: only matching notes are selected (including a note with `[JV-POC]` but no `Ref: OC-`, and a non-JV-POC note, both kept); per-note errors are reported and the run continues; flag combinations are rejected.
7. Document the flag in the Commands table of `AGENTS.md` (one line).

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `apps/api/test/seed/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `AGENTS.md` (Commands table, one line), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Live check (coordinator or human, not this session): approve incident A in live mode, run `pnpm seed --reset-notes`, approve again → notes are `created`, not `already-existed`.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(seed): add a flag to reset approval notes`.
