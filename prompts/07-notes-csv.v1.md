# Session 07: Note and CSV builders

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` sections "Notes and idempotency", "CSV export" and "E1" (delta bullet), then `packages/core/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Implement `runRef`, `buildNoteHtml` and `buildCsv` in `@oca/core`. Pure functions.

## Do

1. `packages/core/src/notes/`: `runRef(incidentId, n)` → `OC-<incidentId>-R<n>`; `buildNoteHtml` producing the HTML in SPEC.md "Notes and idempotency", with all user-provided text HTML-escaped and the `[JV-POC]` prefix. Line text comes from `explainLine`.
2. `packages/core/src/csv/`: `buildCsv` with the exact header and rules in SPEC.md "CSV export" (RFC 4180 quoting, decimal amounts, zero lines and excluded accounts omitted — exclusion is applied by the caller, document how in the function's TSDoc).
3. Both builders use a line's `deltaCents` instead of `creditCents` when it is set (E1: only deltas go into the CSV and notes), and omit lines whose amount is 0.
4. Replace the three stubs in `packages/core/src/index.ts`.
5. Tests: `runRef` format; note HTML equals the SPEC example for the same inputs; HTML escaping of `<script>`; CSV header matches SPEC exactly; CSV quoting of a name containing a comma and a quote; zero lines omitted; `deltaCents` used when present.

## Files you may touch

`packages/core/**`. If a shared type is wrong, stop and explain instead of editing `packages/shared`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rE "Date\.now|new Date\(\)|process\.env|fetch\(" packages/core/src` returns nothing outside tests.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(core): add note and csv builders`.
