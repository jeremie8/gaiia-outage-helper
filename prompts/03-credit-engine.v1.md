# Session 03: Credit engine (pure, fully tested)

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` sections "Credit policy" (definitions, algorithm, explanations, worked examples) and "Decisions" (the human's answers; they override anything that reads differently), then `packages/shared/src/` for the types you implement against.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

Implement `computeCredits(context, policy, now)` in `@oca/core`, plus `runRef`, `buildCsv` and `buildNoteHtml`. Pure functions, no I/O, no clock (`now` is only used for provisional windows of ongoing incidents).

## Do

1. `packages/core/src/credits/`: split into small pure modules — `window.ts` (outage window, service interval, overlap), `period.ts` (billing period containing a date for a given `billingPeriodDay`, including day 29–31 clamping and the `null` fallback from policy), `price.ts` (effective monthly price), `eligibility.ts` (strategy/type/category/status rules), `compute.ts` (assembles lines, accounts, totals by currency), `explain.ts` (turns `ExplanationStep[]` into one plain-English sentence; the UI, CSV and notes all use it).
2. Rounding: always **up** to the cent per line (customer's favour), then cap at the monthly price; sum per account, totals per currency. Use integer arithmetic (`ceil(price × days / periodDays)` on cents) so there are no float errors.
   The minimum-outage rule applies to each subscription's **affected time**, not the incident duration. `customPercent` is ignored; add the `customPercentIgnored` warning to the line when it is set.
3. `packages/core/src/notes/`: `runRef(incidentId, n)` → `OC-<incidentId>-R<n>`; `buildNoteHtml` producing the HTML in SPEC.md "Notes and idempotency", with all user-provided text HTML-escaped and the `[JV-POC]` prefix.
4. `packages/core/src/csv/`: `buildCsv` with the exact header and rules in SPEC.md "CSV export" (RFC 4180 quoting, decimal amounts, zero lines and excluded accounts omitted — exclusion is applied by the caller, document how in the function's TSDoc).
5. Tests (vitest), table-driven where possible:
   - every worked example in SPEC.md (1–13 and the account-level table) as its own named test with the exact expected cents;
   - boundaries: 3h59m vs 4h00m of affected time (incident long, subscription activated late), 24h00m vs 24h01m, a raw amount that is already a whole cent (no extra cent added), billing period day 31 in February, leap year, outage crossing the period boundary, incident with `resolvedAt` null (provisional, uses `now`), subscription with `quantity` 2, custom price beating discounted price, `customPercent` set (ignored + warning), `noBillingPeriodFallback: "fixed30Days"`, multiple currencies;
   - explanation text for at least one credited and one non-credited line (snapshot-free: assert the exact string);
   - CSV quoting of a name containing a comma and a quote; note HTML escaping of `<script>`.
6. Coverage of `packages/core/src/credits` ≥ 95% lines (add `vitest --coverage` config for core only).

## Files you may touch

`packages/core/**`. If a shared type is wrong, stop and explain instead of editing `packages/shared`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm --filter @oca/core test -- --coverage` shows ≥ 95% lines for `src/credits`.
- `grep -rE "Date\.now|new Date\(\)|process\.env|fetch\(" packages/core/src` returns nothing outside tests.

Then stop. Summary, uncertainties (any SPEC rule you found ambiguous while coding), proposed commit message (`feat(core): implement credit engine, csv and note builders`). No commit.
