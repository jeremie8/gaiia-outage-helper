# Session 24: E1 groundwork: credit deltas against prior runs

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` section "E1 — Credit runs and recalculation" and "Decisions" item 10, `packages/shared/src/` (`CreditRun`, `CreditLine`) and `packages/core/src/`. E1 is too big for one parallel session, so its pure logic lands first. Nothing calls it yet; sessions 27–28 wire it in.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The pure E1 logic: credit only what is still owed after earlier runs, and list what changed in the incident since the latest run.

## Do

1. `packages/core/src/runs/`:
   - `applyPriorRuns(result: CreditResult, priorRuns: CreditRun[]): CreditResult`. No prior runs → `result` unchanged. Otherwise fill `previouslyCreditedCents` and `deltaCents` per line; `deltaCents = max(0, creditCents − previously credited for that subscription)`; account and currency totals become delta totals; over-credit is kept as information on the line (previously credited above the new credit).
   - `detectIncidentChanges(incident, latestRun | undefined): IncidentChange[]`: window start/end moved, accounts added/removed, each with old and new values. No run → `[]`. Export the `IncidentChange` type from here.
2. Re-export both from `packages/core/src/index.ts`.
3. Exhaustive tests, including: no prior runs → unchanged; `resolvedAt` moved 1 day later → delta equals exactly the extra days; incident shortened → delta 0 and over-credit reported; account added → full amount; account excluded in run 1 → full amount in run 2; three successive runs; each change kind detected with old and new values.

## Files you may touch

`packages/core/src/runs/**`, `packages/core/src/index.ts`, colocated tests. If a shared type is wrong, stop and explain instead of editing `packages/shared`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rE "Date\.now|new Date\(\)|process\.env|fetch\(" packages/core/src` returns nothing outside tests.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(core): compute credit deltas against prior runs`.
