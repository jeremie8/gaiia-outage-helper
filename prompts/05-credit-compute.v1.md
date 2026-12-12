# Session 05: Credit computation

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` sections "Credit policy" and "Decisions", then `packages/shared/src/credit.ts` and `packages/core/src/credits/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Implement `computeCredits(context, policy, now)` in `@oca/core`. Pure, no I/O, no clock (`now` is only used for provisional windows of ongoing incidents).

## Do

1. `packages/core/src/credits/compute.ts`: follow SPEC.md "Algorithm, per subscription" with the helpers from session 04. Each line carries its `ExplanationStep[]`, `reason` and `warnings`. Assemble lines into accounts and `totalsByCurrency`, and fill `computedForWindow` (provisional when `resolvedAt` is null).
2. Rounding: always **up** to the cent per line (customer's favour), then cap at the monthly price; sum per account, totals per currency. Use integer arithmetic (`ceil(price × days / periodDays)` on cents) so there are no float errors. One billing period and one cap per subscription per incident.
3. The minimum-outage rule applies to each subscription's **affected time**, not the incident duration. `customPercent` is ignored; add the `customPercentIgnored` warning to the line when it is set.
4. Replace the `computeCredits` stub in `packages/core/src/index.ts`.
5. Tests (vitest), table-driven where possible:
   - every worked example in SPEC.md (1–13 and the account-level table) as its own named test with the exact expected cents;
   - boundaries: 3h59m vs 4h00m of affected time (incident long, subscription activated late), 24h00m vs 24h01m, a raw amount that is already a whole cent (no extra cent added), outage crossing the period boundary, incident with `resolvedAt` null (provisional, uses `now`), `customPercent` set (ignored + warning), multiple currencies;
   - a context with an `'UNKNOWN'` currency line: the line is not credited and `totalsByCurrency` has no `'UNKNOWN'` key.
6. Keep coverage of `packages/core/src/credits` ≥ 95% lines.

## Files you may touch

`packages/core/**`. If a shared type is wrong, stop and explain instead of editing `packages/shared`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm --filter @oca/core test -- --coverage` shows ≥ 95% lines for `src/credits`.
- `grep -rE "Date\.now|new Date\(\)|process\.env|fetch\(" packages/core/src` returns nothing outside tests.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (any SPEC rule you found ambiguous while coding). Commit message: `feat(core): implement credit computation`.
