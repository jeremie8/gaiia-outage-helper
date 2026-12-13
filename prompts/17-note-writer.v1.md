# Session 17: Idempotent note writer

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Notes and idempotency"), `apps/api/src/datasource/types.ts` and `packages/core/src/notes/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

A module that writes one note per account without duplicates, reporting a status per account. The approval route (next session) and E1 (with a later `runRef`) both use it.

## Do

1. `apps/api/src/approval/write-notes.ts`: given a `DataSource`, a `runRef` and `{ accountId, html }[]`:
   - list the account's notes; if any note content contains `Ref: <runRef>`, status `already-existed`; else `createAccountNote` with the given HTML, status `created`;
   - concurrency 4;
   - a failure on one account doesn't stop the others: status `failed` with a short message (no stack, no key).
   - Return `{ accountId, status, message? }[]` in input order.
2. Tests with a fake `DataSource` that records calls: first call creates N notes; a second identical call creates 0 and reports `already-existed` for all; a different `runRef` creates new notes; one account failing → others still created and the failure is listed with a message free of stack and key; never more than 4 calls in flight.

## Files you may touch

`apps/api/src/approval/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add idempotent note writer`.
