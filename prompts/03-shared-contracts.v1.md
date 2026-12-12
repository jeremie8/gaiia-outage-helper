# Session 03: Credit result, API contracts and core contract

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` ("Architecture in one paragraph", "Credit policy", "Notes and idempotency", "CSV export", "E1", "E2"), then `packages/shared/src/`. Session 02 added the domain and policy schemas. Extensions run in parallel later and must not need to change these types.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`@oca/shared` exports the credit result and every API DTO. `@oca/core` exports its function signatures (not implementations) as a typed module contract.

## Do

1. `packages/shared/src/credit.ts` — result types:
   - `ExplanationStep` (discriminated union: `price`, `outageWindow`, `serviceOverlap`, `rounding`, `billingPeriod`, `proration`, `cap`, `notCredited` with a `reason` code enum). The enum includes `unknownStatus` and `unknownCurrency` for a subscription status or currency the shared schemas mapped to `'UNKNOWN'`.
   - `CreditLine { subscriptionId, accountId, productName, currency, monthlyPriceCents, affectedHours, creditedDays, periodDays, creditCents, credited: boolean, reason, steps: ExplanationStep[], warnings: "customPercentIgnored"[], previouslyCreditedCents?: number, deltaCents?: number }` (the last two are filled by E1 later; keep them optional).
   - `AccountCredit { accountId, lines, totalCents, currency }`, `CreditResult { incidentId, policy, accounts, totalsByCurrency, computedForWindow { startedAt, endedAt, provisional } }`.
2. `packages/shared/src/dto.ts` — API contracts:
   - `GET /api/policy` → `CreditPolicy` (the ISP policy: defaults merged with `config/credit-policy.json`).
   - `GET /api/incidents` → `IncidentSummary[]` (id, readableId, name, status, severity, startedAt, resolvedAt, impactedAccountCount).
   - `GET /api/incidents/:id/context` → `IncidentContext & { priorRuns: CreditRunSummary[] }` (`priorRuns` empty until E1).
   - `POST /api/incidents/:id/approve` body `{ policy, excludedAccountIds, expectedTotalsByCurrency }` → `{ runRef, csv, csvFileName, notes: { accountId, status: "created" | "already-existed" | "failed", message? }[] }`; 409 body `{ error: "TOTALS_MISMATCH", serverTotals }`.
   - `CreditRun`, `CreditRunSummary` (shape from SPEC.md E1) and `Notice { accountId, channel: "email" | "sms" | "skipped", skipReason?, subject?, body }` — types only, used by E1/E2.
   - Replace the scaffold's placeholder DTO if it is no longer used.
3. `packages/core/src/index.ts` — declare the module contract as exported function types with implementations that `throw new Error("not implemented")` **only** for: `computeCredits(context, policy, now): CreditResult`, `buildCsv(result, context, runRef): string`, `buildNoteHtml(accountCredit, context, runRef): string`, `runRef(incidentId, runNumber): string`. Add one test per function asserting it is exported (they get real tests in later sessions).
4. Tests for every new schema: a valid sample parses; a wrong sample fails with a useful path.

## Files you may touch

`packages/shared/**`, `packages/core/**`. Nothing else.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Every type in SPEC.md's E1 and E2 sections has a matching export.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (especially any SPEC ambiguity you had to resolve). Commit message: `feat(shared): add credit result and api contract types`.
