# Session 06: Plain-language credit explanations

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` sections "Explanations", "Algorithm, per subscription" and "Worked examples", then `packages/shared/src/credit.ts` and `packages/core/src/credits/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`explainLine(line)` in `@oca/core` turns a line's `ExplanationStep[]` into one plain-English sentence. The UI, the CSV and the notes all use it.

## Do

1. `packages/core/src/credits/explain.ts`: one sentence per line, in the style of SPEC.md "Explanations":
   - credited: "Super 500 — $57.99/month. Outage 72h (Jun 10 00:00 → Jun 13 00:00 UTC), in service the whole time. 72h rounds up to 3 days. Billing period Jun 1 → Jun 30 = 30 days. $57.99 × 3 ÷ 30 = $5.80.";
   - not credited, naming the rule: "Router — not credited: equipment (category OTHER) is excluded by policy.", "affected for 3h, under the 4h minimum", "not in service during the outage";
   - capped lines say so; provisional windows say the end is "now";
   - the `customPercentIgnored` warning is part of the sentence.
2. Format money and dates inside core with explicit UTC and currency, no locale or clock lookups.
3. Export `explainLine` from `packages/core/src/index.ts`.
4. Tests: assert exact strings (no snapshots) for the SPEC example above, the Router line, an under-minimum line, a not-in-service line, a capped line, a provisional line and a `customPercent` line.
5. Keep coverage of `packages/core/src/credits` ≥ 95% lines.

## Files you may touch

`packages/core/**`. If a shared type is wrong, stop and explain instead of editing `packages/shared`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm --filter @oca/core test -- --coverage` shows ≥ 95% lines for `src/credits`.
- `grep -rE "Date\.now|new Date\(\)|process\.env|fetch\(" packages/core/src` returns nothing outside tests.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(core): add plain-language credit explanations`.
