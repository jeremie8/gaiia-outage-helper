# Session 02: Shared domain and policy schemas

Outage Credit Assistant POC. Read `CLAUDE.md`, then `SPEC.md` (especially "Architecture in one paragraph" and "Credit policy"), then `docs/api-notes.md`. This session and the next define the stable types every later session codes against. Get them right: extensions run in parallel later and must not need to change them.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`@oca/shared` exports Zod schemas + inferred types for the normalized domain and for the credit policy.

## Do

1. `packages/shared/src/domain.ts` — normalized, gaiia-independent types (Zod schema + `z.infer` type each). Times are ISO strings in DTOs; money is integer cents + `Currency`.
   - `Incident { id, readableId, name, status, severity, startedAt, resolvedAt | null, estimatedResolvedAt | null, impactedAccountIds }`
   - `Account { id, readableId, displayName, billingPeriodDay | null, billingCycleEnabled, communicationPreferences { email, sms }, primaryContact { email, mobilePhone | null, communicationTypeSubscriptions: string[] } }`
   - `Subscription { id, accountId, status, quantity, activatedAt | null, suspendedAt | null, unassignedAt | null, customPriceCents | null, discountedPriceCents | null, customPercent | null, productVersion { id, priceCents, currency, paymentStrategy, usageType | null }, product { name, type, categoryName, categoryType } }`
   - `IncidentContext { incident, accounts: Account[], subscriptions: Subscription[], fetchedAt }`
2. `packages/shared/src/policy.ts` — `CreditPolicy` schema with every key in SPEC.md "Policy values" (`minimumOutageHours`, `roundUpToWholeDays`, `capAtOneBillingPeriod`, `creditablePaymentStrategies`, `creditableProductTypes`, `creditableCategoryTypes`, `excludedStatuses`, `noBillingPeriodFallback: "calendarMonth" | "fixed30Days"`, `noticeRequiredContactSubscription: string | null`). Export `DEFAULT_POLICY` with the defaults from that table. Also export `CreditPolicyOverride` (every key optional, unknown keys rejected) and `mergePolicy(override): CreditPolicy`, used to apply an ISP's `config/credit-policy.json`.
3. Re-export both from `packages/shared/src/index.ts`.
4. Tests for every schema: a valid sample parses; a wrong sample fails with a useful path. Policy: `DEFAULT_POLICY` parses with its own schema, `mergePolicy({})` equals it, a partial override changes only its keys, an unknown override key fails.

## Files you may touch

`packages/shared/**`. Nothing else.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `DEFAULT_POLICY` parses with its own schema; `mergePolicy({})` equals it; an unknown override key fails (tests).

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (especially any SPEC ambiguity you had to resolve). Commit message: `feat(shared): add domain and policy schemas`.
