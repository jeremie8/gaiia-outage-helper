# Session 02: Shared domain types and interfaces

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` (especially "Architecture in one paragraph" and "Credit policy"), then `docs/api-notes.md`. This session defines the stable types every later session codes against. Get them right: extensions run in parallel later and must not need to change them.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

`@oca/shared` exports Zod schemas + inferred types for the domain, the policy, the credit result, and the API DTOs. `@oca/core` exports the function signatures (not implementations) as a typed module contract.

## Do

1. `packages/shared/src/domain.ts` — normalized, gaiia-independent types (Zod schema + `z.infer` type each). Times are ISO strings in DTOs; money is integer cents + `Currency`.
   - `Incident { id, readableId, name, status, severity, startedAt, resolvedAt | null, estimatedResolvedAt | null, impactedAccountIds }`
   - `Account { id, readableId, displayName, billingPeriodDay | null, billingCycleEnabled, communicationPreferences { email, sms }, primaryContact { email, mobilePhone | null, communicationTypeSubscriptions: string[] } }`
   - `Subscription { id, accountId, status, quantity, activatedAt | null, suspendedAt | null, unassignedAt | null, customPriceCents | null, discountedPriceCents | null, customPercent | null, productVersion { id, priceCents, currency, paymentStrategy, usageType | null }, product { name, type, categoryName, categoryType } }`
   - `IncidentContext { incident, accounts: Account[], subscriptions: Subscription[], fetchedAt }`
2. `packages/shared/src/policy.ts` — `CreditPolicy` schema with every key in SPEC.md "Policy values" (`minimumOutageHours`, `roundUpToWholeDays`, `capAtOneBillingPeriod`, `creditablePaymentStrategies`, `creditableProductTypes`, `creditableCategoryTypes`, `excludedStatuses`, `noBillingPeriodFallback: "calendarMonth" | "fixed30Days"`, `noticeRequiredContactSubscription: string | null`). Export `DEFAULT_POLICY` with the defaults from that table. Also export `CreditPolicyOverride` (every key optional, unknown keys rejected) and `mergePolicy(override): CreditPolicy`, used to apply an ISP's `config/credit-policy.json`.
3. `packages/shared/src/credit.ts` — result types:
   - `ExplanationStep` (discriminated union: `price`, `outageWindow`, `serviceOverlap`, `rounding`, `billingPeriod`, `proration`, `cap`, `notCredited` with a `reason` code enum).
   - `CreditLine { subscriptionId, accountId, productName, currency, monthlyPriceCents, affectedHours, creditedDays, periodDays, creditCents, credited: boolean, reason, steps: ExplanationStep[], warnings: "customPercentIgnored"[], previouslyCreditedCents?: number, deltaCents?: number }` (the last two are filled by E1 later; keep them optional).
   - `AccountCredit { accountId, lines, totalCents, currency }`, `CreditResult { incidentId, policy, accounts, totalsByCurrency, computedForWindow { startedAt, endedAt, provisional } }`.
4. `packages/shared/src/dto.ts` — API contracts:
   - `GET /api/policy` → `CreditPolicy` (the ISP policy: defaults merged with `config/credit-policy.json`).
   - `GET /api/incidents` → `IncidentSummary[]` (id, readableId, name, status, severity, startedAt, resolvedAt, impactedAccountCount).
   - `GET /api/incidents/:id/context` → `IncidentContext & { priorRuns: CreditRunSummary[] }` (`priorRuns` empty until E1).
   - `POST /api/incidents/:id/approve` body `{ policy, excludedAccountIds, expectedTotalsByCurrency }` → `{ runRef, csv, csvFileName, notes: { accountId, status: "created" | "already-existed" | "failed", message? }[] }`; 409 body `{ error: "TOTALS_MISMATCH", serverTotals }`.
   - `CreditRun`, `CreditRunSummary` (shape from SPEC.md E1) and `Notice { accountId, channel: "email" | "sms" | "skipped", skipReason?, subject?, body }` — types only, used by E1/E2.
5. `packages/core/src/index.ts` — declare the module contract as exported function types with implementations that `throw new Error("not implemented")` **only** for: `computeCredits(context, policy, now): CreditResult`, `buildCsv(result, context, runRef): string`, `buildNoteHtml(accountCredit, context, runRef): string`, `runRef(incidentId, runNumber): string`. Add one test per function asserting it is exported (they get real tests in later sessions).
6. Tests for every schema: valid sample parses; a wrong sample fails with a useful path.

## Files you may touch

`packages/shared/**`, `packages/core/**`. Nothing else.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `DEFAULT_POLICY` parses with its own schema; `mergePolicy({})` equals it; an unknown override key fails (tests).
- Every type in SPEC.md's E1 and E2 sections has a matching export.

Then stop. Summary, uncertainties (especially any SPEC ambiguity you had to resolve), proposed commit message (`feat(shared): add domain, policy, credit and api contract types`). No commit.
