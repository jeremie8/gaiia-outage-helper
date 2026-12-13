# Session 23m: Parse gaiia responses instead of casting them

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Validate at boundaries" and "Tolerate unexpected data"), `docs/api-notes.md`, `apps/api/src/gaiia/`, `apps/api/src/datasource/live.ts` and `scripts/seed/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`apps/api/src/gaiia/client.ts` ends with `return z.custom<TResult>().parse(data)`, which is a cast of external data to the generated type. Replace it so every gaiia response is checked by a schema at the call site. Behaviour stays the same for valid responses.

Don't add packages.

## Do

1. `request(document, variables, schema)`: the third argument is a Zod schema for the fields that caller actually reads; `request` returns `schema.parse(data)`'s output. A response that fails the schema raises a `GaiiaError` with code `INVALID_RESPONSE` (no response body or key in the message). The generated `TypedDocumentNode` still types the variables.
2. Update every caller: `apps/api/src/datasource/live.ts` (5 calls) and the seed modules `scripts/seed/{incident-a,customers,reset-notes,note-check}.ts` and any other caller `pnpm typecheck` finds. Keep each schema small: only the fields used, with `.passthrough()` or the default object behaviour so extra fields gaiia adds later don't break anything. Put schemas next to their caller, or in `apps/api/src/gaiia/schemas.ts` when the live data source and the seed share one.
3. Where the live data source then maps values, keep the existing "drop with a warning" behaviour for a malformed record: a schema failure on one account's subscriptions must not fail the whole incident (session 23j's rule). Use per-record `safeParse` there rather than failing the whole response.
4. Tests: a valid response parses unchanged; a response missing a used field raises `INVALID_RESPONSE`; an extra unknown field is accepted; the live data source still drops one malformed account with a warning. Update existing client tests for the new signature.

## Files you may touch

`apps/api/src/gaiia/**` (not `generated/`), `apps/api/src/datasource/live.ts`, `scripts/seed/**`, `scripts/seed.ts`, `apps/api/test/seed/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rn "z.custom" apps/api/src scripts` returns nothing (tests included).

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `fix(api): parse gaiia responses instead of casting them`.
