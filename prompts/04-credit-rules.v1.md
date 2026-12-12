# Session 04: Credit rules: window, period, price, eligibility

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` sections "Credit policy" (definitions, policy values, algorithm, worked examples) and "Decisions" (the human's answers; they override anything that reads differently), then `packages/shared/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The pure helpers `computeCredits` will assemble next session: outage window and service overlap, billing period, effective price, eligibility. No I/O, no clock.

## Do

1. `packages/core/src/credits/`, small pure modules:
   - `window.ts`: outage window (`resolvedAt`, or `now` passed in when null, flagged provisional), service interval (start `activatedAt`; end = earliest of `unassignedAt` and, when status is `SUSPENDED`, `suspendedAt`), overlap in hours.
   - `period.ts`: billing period containing a date for a given `billingPeriodDay`, including day 29–31 clamping and the `null` fallback from policy (`calendarMonth` or `fixed30Days`).
   - `price.ts`: effective monthly price (first non-null of custom, discounted, product version price) × `quantity`; reports whether `customPercent` is set.
   - `eligibility.ts`: payment strategy, product type, category type and status rules from the policy, returning the reason code of the first failing rule. A subscription with status `'UNKNOWN'` or `productVersion.currency` `'UNKNOWN'` is never eligible, whatever the policy says: it fails with `unknownStatus` or `unknownCurrency` so a human sees it as a `notCredited` step. Two different unknown currencies would otherwise be summed into one `'UNKNOWN'` total, and an unrecognised status must not pay out silently. An `'OTHER'` category (the shared fallback) follows the normal `creditableCategoryTypes` rule.
2. Times are UTC epoch milliseconds inside core; money is integer cents.
3. Tests (vitest), table-driven where possible: billing period day 31 in February, leap year, `noBillingPeriodFallback: "fixed30Days"`, `billingPeriodDay` null; `quantity` 2; custom price beating discounted price; discounted beating list; suspended before and during the outage; cancelled before; pending; activated after; each eligibility rule on and off; status `'UNKNOWN'` and currency `'UNKNOWN'` not credited even under a policy that allows everything; category `'OTHER'` credited or not per `creditableCategoryTypes`.
4. Add `vitest --coverage` config for core only (add the coverage provider as a core dev dependency if missing). Coverage of `packages/core/src/credits` ≥ 95% lines.

## Files you may touch

`packages/core/**`, and `pnpm-lock.yaml` only for the coverage provider. If a shared type is wrong, stop and explain instead of editing `packages/shared`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm --filter @oca/core test -- --coverage` shows ≥ 95% lines for `src/credits`.
- `grep -rE "Date\.now|new Date\(\)|process\.env|fetch\(" packages/core/src` returns nothing outside tests.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (any SPEC rule you found ambiguous while coding). Commit message: `feat(core): add credit window, period, price and eligibility rules`.
