# PLAN

Ordered sessions after session 00. One prompt per session, one commit per session, made by the human after review. Each prompt below is also saved as `prompts/NN-slug.v1.md`; the file is the source of truth (see `prompts/README.md` for the versioning rule). `prompts/ORCHESTRATOR.md` explains how a coordinator thread runs them.

**Workflow rule for every session:** never run `git commit` or `git push`. When done and all checks pass, stop with a summary, uncertainties and a proposed commit message. The human commits.

**Before session 03**, answer the open questions at the end of `SPEC.md`. Sessions 01, 02 and 04 don't depend on them.

## Order and dependencies

```
01 scaffold
 └─ 02 shared types
     ├─ 03 credit engine ───────────────┐      (03 and 04 may run in parallel)
     └─ 04 gaiia client + data sources  │
         └─ 05 seed + fixtures          │
             └─ 06 read API routes      │
                 ├─ 07 approval API ◄───┤
                 └─ 08 web review ◄─────┘
                     └─ 09 web approval (needs 07 + 08)   ← core feature complete
                         └─ 10 extension seams
                             ├─ 11a E1 credit runs     ┐
                             ├─ 11b E2 customer notices ├─ parallel worktrees, same base commit
                             └─ 11c E3 policy editor   ┘
                                 └─ 12 merge extensions
                                     └─ 13 docs
```

| # | Session | Prompt file | Depends on | Parallel with |
|---|---|---|---|---|
| 01 | Monorepo scaffold | `01-scaffold.v1.md` | 00 | — |
| 02 | Shared domain types and interfaces | `02-shared-types.v1.md` | 01 | — |
| 03 | Credit engine | `03-credit-engine.v1.md` | 02, SPEC open questions | 04 |
| 04 | gaiia client and data sources | `04-gaiia-client.v1.md` | 02 | 03 |
| 05 | Idempotent seed and fixtures | `05-seed-fixtures.v1.md` | 04 | 03 |
| 06 | Read API routes | `06-api-incidents.v1.md` | 05 | 03 |
| 07 | Approval endpoint | `07-approval-api.v1.md` | 03, 06 | 08 |
| 08 | Web review table | `08-web-review.v1.md` | 03, 06 | 07 |
| 09 | Web approval flow | `09-web-approval.v1.md` | 07, 08 | — |
| 10 | Extension seams | `10-extension-seams.v1.md` | 09 | — |
| 11a | E1 credit runs | `11a-credit-runs.v1.md` | 10 | 11b, 11c |
| 11b | E2 customer notices | `11b-customer-notices.v1.md` | 10 | 11a, 11c |
| 11c | E3 policy editor | `11c-policy-editor.v1.md` | 10 | 11a, 11b |
| 12 | Merge extensions | `12-merge-extensions.v1.md` | 11a, 11b, 11c | — |
| 13 | Docs | `13-docs.v1.md` | 12 | — |

Parallel sessions other than 11a–c (03 ∥ 04, 07 ∥ 08) touch disjoint folders too, but are optional: run them sequentially if you prefer simpler reviews.

## Parallel extensions

Session 10 puts every shared wiring point in place (interfaces, no-op implementations, the three panels already rendered in `ReviewPage`), so each extension only fills folders it owns. All three branch from the commit of session 10. None may add dependencies, so `pnpm-lock.yaml` stays untouched.

### Ownership

| Extension | Owns (may edit) | Must not edit |
|---|---|---|
| E1 runs (11a) | `packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**` | `packages/shared/**`, `ReviewPage.tsx`, `ReviewTable.tsx`, approve route, `app.ts` |
| E2 notices (11b) | `packages/core/src/notices/**`, `apps/web/src/features/notices/**` | `packages/shared/**`, `ReviewPage.tsx`, all of `apps/api` |
| E3 policy editor (11c) | `apps/web/src/features/policy-editor/**` | `packages/shared/**`, `useReviewState.ts`, `ReviewPage.tsx`, all of `apps/api` |

### Expected merge points

With the ownership above, the three merges should be textually clean. The places where a conflict can still appear, and how to resolve each:

| File | Why it might conflict | Resolution |
|---|---|---|
| `packages/core/src/index.ts` | An extension adds an export next to the seam's re-exports. | Keep all exports. |
| `apps/web/src/features/review/ReviewPage.tsx` | An extension needed layout changes despite the rule. | Keep all three panels; take the layout change only if it doesn't move another panel. |
| `packages/shared/src/*.ts` | An extension found a missing field (it should have stopped and reported instead). | Add the union of fields; re-run all tests. |
| `prompts/README.md` | Journal entries appended by the orchestrator on different branches. | Keep all entries, in session order. |
| `CLAUDE.md` | An extension documented itself. | Keep both paragraphs. |

Semantic merge points (no textual conflict, but behaviour must be checked in session 12): E3's edited policy → E1's saved run and E2's notices; E1's `deltaCents` → E2's notice amounts.

## Sessions

### Session 01: Monorepo scaffold

- **Goal**: Empty working monorepo: web + api + core + shared, `pnpm dev` and all checks green.
- **Files it may touch**: root config, `apps/**`, `packages/**`, `.gitignore`, `pnpm-lock.yaml`, `CLAUDE.md` commands table
- **Prompt file**: [`prompts/01-scaffold.v1.md`](prompts/01-scaffold.v1.md)
- **Acceptance**:

```sh
pnpm install && pnpm typecheck && pnpm lint && pnpm test && pnpm build
curl -s localhost:3001/api/health   # while pnpm dev runs
pnpm codegen && git diff --exit-code apps/api/src/gaiia/generated
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 01: Monorepo scaffold

You are working on the Outage Credit Assistant, a local full-stack POC on top of the gaiia GraphQL API. Read `CLAUDE.md` (stack, conventions, definition of done) and skim `SPEC.md` before starting. This session creates the empty, working skeleton every later session builds on. No domain logic yet.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A pnpm workspace with `apps/web`, `apps/api`, `packages/shared`, `packages/core`, where `pnpm dev` starts API and web together and `pnpm typecheck && pnpm lint && pnpm test && pnpm build` is green.

## Do

1. Root: `package.json` (private, `"type": "module"`, `engines.node >= 22.13`, `packageManager` pinned to the installed pnpm), `pnpm-workspace.yaml`, `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, ESM, `moduleResolution: bundler` or `nodenext` consistently), ESLint flat config with `typescript-eslint`, Prettier config, `.gitignore` additions (`node_modules`, `dist`, `coverage`, `data/`, `*.sqlite`; keep `.env`). Root scripts: `dev`, `dev:mock`, `typecheck`, `lint`, `test`, `build` running across all packages.
2. `packages/shared` (`@oca/shared`) and `packages/core` (`@oca/core`): TypeScript libraries consumable from both Vite and Node without a build step in dev (source exports or TS project references; pick one, explain it in your summary). Each exports one trivial function with one vitest test, only so the pipeline is proven. Add `zod` to `shared`.
3. `apps/api`: Fastify + TypeScript, `tsx watch` in dev, `tsc` build. Port 3001. `GET /api/health` → `{ ok: true, dataSource: "live" | "mock" }`. Data source = `mock` if `DATA_SOURCE=mock` or `GAIIA_API_KEY` is unset, else `live`. Load `.env` with `node --env-file-if-exists=.env` or `dotenv`; never log the key. One vitest test using `app.inject`.
4. `apps/web`: Vite + React 18 + TypeScript, port 5173, dev proxy `/api` → `http://localhost:3001`. TanStack Query installed. One page showing the app name and the health result (`live`/`mock`). One test with `@testing-library/react` + jsdom.
5. `pnpm dev` runs API and web together (e.g. `concurrently` or `pnpm -r --parallel`). `pnpm dev:mock` sets `DATA_SOURCE=mock`.
6. GraphQL codegen wiring in `apps/api`: `codegen.ts` reading `../../docs/schema.graphql`, documents `src/gaiia/operations/**/*.graphql`, output `src/gaiia/generated/`. Add one tiny operation (`query Ping { incidents(first: 1) { nodes { id } } }`) so codegen produces output. Root script `pnpm codegen`. Commit-ready generated output.
7. Update the Commands table in `CLAUDE.md` only if a command differs from what it says.

## Files you may touch

Root config files, `apps/**`, `packages/**`, `CLAUDE.md` (commands table only), `.gitignore`, `pnpm-lock.yaml`. Do not touch `SPEC.md`, `PLAN.md`, `docs/`, `prompts/`, `scripts/explore/`.

## Acceptance

- `pnpm install && pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev` serves http://localhost:5173 showing the data source; `curl localhost:3001/api/health` returns JSON.
- `pnpm codegen` regenerates with no diff.

Then stop. Summary, uncertainties, proposed commit message (`chore: scaffold pnpm monorepo with web, api, core and shared`). No commit.
````

</details>

### Session 02: Shared domain types and interfaces

- **Goal**: Stable domain, policy, credit-result and API contract types in `@oca/shared`; core function signatures.
- **Files it may touch**: `packages/shared/**`, `packages/core/**`
- **Prompt file**: [`prompts/02-shared-types.v1.md`](prompts/02-shared-types.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 03: Credit engine (pure, fully tested)

- **Goal**: Pure credit engine, CSV and note builders with every SPEC worked example as a test.
- **Files it may touch**: `packages/core/**`
- **Prompt file**: [`prompts/03-credit-engine.v1.md`](prompts/03-credit-engine.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm --filter @oca/core test -- --coverage   # >= 95% lines in src/credits
! grep -rE 'Date\.now|new Date\(\)|process\.env|fetch\(' packages/core/src --include='*.ts' --exclude='*.test.ts'
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 04: gaiia client and data sources

- **Goal**: Typed gaiia client (pagination, rate limits, errors) and live/mock `DataSource`.
- **Files it may touch**: `apps/api/src/gaiia/**`, `apps/api/src/datasource/**`, `apps/api/test/**`, `apps/api/codegen.ts`, `apps/api/package.json`, `pnpm-lock.yaml`
- **Prompt file**: [`prompts/04-gaiia-client.v1.md`](prompts/04-gaiia-client.v1.md)
- **Acceptance**:

```sh
pnpm codegen && git diff --exit-code apps/api/src/gaiia/generated
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 04: gaiia client and data sources

Outage Credit Assistant POC. Read `CLAUDE.md`, then all of `docs/api-notes.md` (pagination limits, rate limits, error shapes, field locations), then `packages/shared/src/domain.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A typed, tested gaiia client in `apps/api` and a `DataSource` interface with a live (gaiia) and a mock (fixtures) implementation. No routes yet.

## Do

1. `apps/api/src/gaiia/operations/*.graphql`: `ListIncidents`, `IncidentWithImpactedAccounts`, `AccountForCredit` (see the example in api-notes), `AccountNotes`, `CreateNote`. Run `pnpm codegen`. Remove the `Ping` placeholder.
2. `apps/api/src/gaiia/client.ts`: `createGaiiaClient({ apiKey, endpoint, fetch })` → `request(document, variables)`.
   - Sends `X-Gaiia-Api-Key`. Never includes the key in thrown errors or logs.
   - On `RATE_LIMITED` (GraphQL error extension), waits until `extensions.retryAt` (cap 30s) and retries once. No blind retries on other errors.
   - Throws a typed `GaiiaError { code, message, httpStatus }` for top-level GraphQL errors (`EXCESSIVE_PAGINATION` arrives as HTTP 500 — don't treat it as transient).
3. `apps/api/src/gaiia/paginate.ts`: generic helper looping `first`/`after` until `hasNextPage` is false. Respect the per-field max (250 top level, 100 for `Account.billingSubscriptions`).
4. `apps/api/src/gaiia/mappers.ts`: generated types → `@oca/shared` domain types. Parse the result through the shared Zod schemas (no `as` casts).
5. `apps/api/src/datasource/types.ts`:
   ```ts
   interface DataSource {
     listIncidents(): Promise<IncidentSummary[]>;
     getIncidentContext(incidentId: string): Promise<IncidentContext>;
     listAccountNotes(accountId: string): Promise<{ id: string; content: string }[]>;
     createAccountNote(accountId: string, html: string): Promise<{ id: string }>;
   }
   ```
   - `live.ts`: implements it with the client. `getIncidentContext` fetches the incident, all impacted accounts (paginated), then each account's subscriptions; limit concurrency to 4.
   - `mock.ts`: reads `fixtures/*.json` (format: one `incidents.json` with `IncidentSummary[]` and one `context-<incidentId>.json` per incident, plus `notes.json`), validated with Zod. Notes created in mock mode are kept in memory for the process lifetime. If `fixtures/` doesn't exist yet, use a small hand-written fixture under `apps/api/test/fixtures/` for tests and make the mock data source fail with a clear message telling the user to run the seed session.
   - `index.ts`: `createDataSource(env)` picks live or mock (same rule as `/api/health`).
6. Tests with a fake `fetch` (no network): pagination across 3 pages, `RATE_LIMITED` then success, `EXCESSIVE_PAGINATION` surfaces as `GaiiaError`, mapper of a realistic `AccountForCredit` response (use values shaped like the sandbox: Super 500 5799 USD, a Router, a DISCOUNT), API key absent from every error message.

## Files you may touch

`apps/api/src/gaiia/**`, `apps/api/src/datasource/**`, `apps/api/test/**`, `apps/api/codegen.ts`, `apps/api/package.json` (deps only), `pnpm-lock.yaml`. Not `packages/**`, not `fixtures/` (the seed session creates it).

## Acceptance

- `pnpm codegen` produces no diff after your last run.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Optional manual smoke (needs `.env`): a one-off `tsx` call of `live.listIncidents()` lists the two sandbox incidents. Report the result; do not create any data.

Then stop. Summary, uncertainties, proposed commit message (`feat(api): add gaiia client, pagination and data sources`). No commit.
````

</details>

### Session 05: Idempotent seed and offline fixtures

- **Goal**: Idempotent sandbox seed: two `[JV-POC]` incidents, `[JV-POC]` customers and subscriptions, plus offline fixtures for mock mode.
- **Files it may touch**: `scripts/seed*`, `fixtures/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`, root `package.json` script, `docs/api-notes.md` Notes section
- **Prompt file**: [`prompts/05-seed-fixtures.v1.md`](prompts/05-seed-fixtures.v1.md)
- **Acceptance**:

```sh
pnpm seed && pnpm seed   # second run: no changes
DATA_SOURCE=mock pnpm --filter api test
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 05: Idempotent seed and offline fixtures

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Seeding constraints", "Mutation inputs", "Notes"), `SPEC.md` ("Notes and idempotency", Decision 13), and `apps/api/src/datasource/`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

`pnpm seed` creates (or finds) two `[JV-POC]` incidents in the sandbox: A, a resolved past outage on existing accounts; B, an outage on `[JV-POC]` customers and subscriptions the seed creates. Then it snapshots fixture data for mock mode. Running it twice changes nothing the second time.

## Do

1. `scripts/seed.ts` (run with `tsx`, reuses the gaiia client from `apps/api/src/gaiia`; add the needed operations `CreateIncident`, `UpdateIncident`, `AddImpactedAccounts`, `CreateAccount`, `AssignBillingSubscriptions` to `apps/api/src/gaiia/operations/` and re-run codegen). Every record the seed creates has `[JV-POC]` in its name, and is found again by that exact name on the next run.
   **Incident A (existing accounts):**
   - Look for the non-archived incident named `[JV-POC] Fiber cut — Riverside node`. If none, create it with `status: RESOLVED`, `severity: HIGH`, a 3-day window in the past (fixed dates, e.g. `2026-11-03T06:00:00Z` → `2026-11-06T06:00:00Z`, so results are stable), and a description saying it's test data.
   - If it exists but its window differs from the seed constants, update it (remember `UpdateIncidentInput.startedAt` is required).
   - Pick 8–12 existing accounts covering: active internet plan, a Router line, a discount line, a cancelled subscription, a pending subscription, a suspended subscription, accounts with `billingPeriodDay` null and non-null, email-only / sms+email / opted-out communication preferences. Select them by querying, not by hard-coded IDs; print why each one was chosen. Add only those not already impacted (all-or-nothing mutation).
   **Seeded customers and incident B:**
   - Probe first: create one account `[JV-POC] Seed 01 — Active plan` and assign it one `ACTIVE` internet plan. If that fails with `DISABLED_BILLING_CYCLE_NEEDS_PENDING_STATUS` (see "Seeding constraints"), don't work around it. Never put subscriptions on accounts without the prefix. Keep that account with a `PENDING` subscription, skip the remaining `ACTIVE` cases, and report it.
   - Otherwise create 6–8 accounts named `[JV-POC] Seed NN — <case>`, with `example.com` emails and `+1555000NNNN` phones, a fixed fake address, and a mix of email-only, SMS + email and opted-out preferences. Give them subscriptions, each with `name` `[JV-POC] seed-NN-<case>`, built from existing sandbox product versions (query them, don't hard-code IDs):
     - custom price;
     - discounted price;
     - quantity 2;
     - `customPercent`;
     - `PENDING`;
     - `SUSPENDED`;
     - a Router line;
     - a discount line.
   - Incident B, `[JV-POC] Seeded customers outage`: `startedAt` = the earliest seeded `activatedAt` minus 2h, so every seeded line is "activated mid-outage". Status `ONGOING`, with all seeded accounts impacted. Use fixed values on re-runs: read them back, never recompute them.
   - `pnpm seed --resolve`: if incident B is still ongoing and at least 4h have passed since it started, set it `RESOLVED` with `resolvedAt` = now. Otherwise print why not and change nothing.
   - Verify note HTML storage: create **one** note on the first selected account containing `[JV-POC] seed check` with an HTML comment, read it back, report whether the comment survived, then delete that note. Write the finding into `docs/api-notes.md` under "Notes".
   - Print a summary. Never print the API key.
2. Fixture snapshot: write `fixtures/incidents.json`, `fixtures/context-<incidentId>.json` for both `[JV-POC]` incidents and the larger existing sandbox incident, and `fixtures/notes.json` (empty array), in exactly the format `apps/api/src/datasource/mock.ts` validates. Personal data: keep sandbox names; replace emails with `customer<N>@example.com` and phones with `+1555000<NNNN>`.
3. Synthetic edge-case fixture (Decision 13: covers what the sandbox can't express, mainly timings relative to a past outage): `fixtures/context-synthetic-edge-cases.json` plus its entry in `incidents.json` (incident id `synthetic-edge-cases`), with an incident name ending in `(synthetic)`, covering SPEC worked examples 1–13 (custom price, quantity 2, `customPercent` set, mid-outage activation, activation under 4h before resolution, mid-outage suspension, null billing period).
4. Tests: the seed's pure parts (account selection from a fixture list, "already seeded?" decisions for incidents, accounts and subscriptions, update-needed decision, the `--resolve` rule) are unit tested with fake data. The mock data source loads every committed fixture without error.
5. Root script `pnpm seed`. Document it in `CLAUDE.md` commands only if the name differs.

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `fixtures/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`, root `package.json` (script only), `docs/api-notes.md` ("Notes" section only).

## Acceptance

- `pnpm seed` run twice: the second run reports "no changes" for incidents, seeded accounts, subscriptions and impacted accounts.
- `DATA_SOURCE=mock pnpm --filter api test` passes with the real fixtures.
- `grep -r "$GAIIA_API_KEY" fixtures scripts apps` (run in your shell with the env loaded) finds nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop. Summary (include both incident ids, the chosen and created accounts with reasons, and the billing-cycle probe result), uncertainties, proposed commit message (`feat(seed): add idempotent sandbox seed and offline fixtures`). No commit.
````

</details>

### Session 06: Read API routes

- **Goal**: `GET /api/incidents`, `GET /api/incidents/:id/context` and `GET /api/policy` (per-ISP policy file), with error mapping and a short cache.
- **Files it may touch**: `apps/api/src/{app,server}.ts`, `apps/api/src/routes/**`, `apps/api/src/cache/**`, `apps/api/src/policy/**`, `config/credit-policy.json`, `apps/api/test/**`
- **Prompt file**: [`prompts/06-api-incidents.v1.md`](prompts/06-api-incidents.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
curl -s localhost:3001/api/incidents   # while pnpm dev:mock runs
curl -s localhost:3001/api/policy
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 06: Read API routes

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Architecture in one paragraph", "Where the policy lives"), `packages/shared/src/dto.ts`, and `apps/api/src/datasource/`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

The read endpoints the web app needs: incidents (backed by the `DataSource`) and the ISP's credit policy.

## Do

1. `apps/api/src/app.ts`: `buildApp({ dataSource })` factory (so tests inject a fake), used by `server.ts`. Keep `/api/health`.
2. `apps/api/src/routes/incidents.ts`:
   - `GET /api/incidents` → `IncidentSummary[]`, resolved first, then by `startedAt` desc.
   - `GET /api/incidents/:id/context` → `IncidentContext & { priorRuns: [] }` (E1 fills `priorRuns` later; keep the field so the contract is stable).
   - Validate params and serialize responses with the `@oca/shared` Zod schemas.
3. Per-ISP policy:
   - `config/credit-policy.json`: the full default policy written out, so an ISP sees every key it can change.
   - `apps/api/src/policy/load.ts`: read the file (path overridable with `CREDIT_POLICY_FILE`), parse with `CreditPolicyOverride`, return `mergePolicy(override)`. Missing file → defaults. Invalid file → throw an error naming the file and the bad key; `server.ts` exits with it at startup.
   - `GET /api/policy` → the loaded policy. `buildApp` takes `policy` as an option so tests inject one.
4. Error mapping in one Fastify error handler: unknown incident (`INCIDENT_NOT_FOUND`) → 404 `{ error: "INCIDENT_NOT_FOUND" }`; `GaiiaError` rate limited → 503 with `retryAt`; anything else → 502 `{ error: "UPSTREAM_ERROR" }` with no internal details and never the API key.
5. In-memory cache of incident context per id for 60 seconds, bypassed with `?fresh=1`. Keep it a small module with its own test.
6. Tests with `app.inject` and a fake `DataSource`: ordering, 404, 502 shape, cache hit/bypass, response validates against the shared schema. Policy loader: missing file, valid partial override, invalid key; the committed `config/credit-policy.json` equals `DEFAULT_POLICY`. One test runs against the mock data source and real `fixtures/`.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/**`, `apps/api/src/cache/**`, `apps/api/src/policy/**`, `config/credit-policy.json`, `apps/api/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock` then `curl -s localhost:3001/api/incidents | head` lists the `[JV-POC]` incident; `curl -s localhost:3001/api/incidents/<id>/context` returns accounts and subscriptions; `curl -s localhost:3001/api/policy` returns the policy.

Then stop. Summary, uncertainties, proposed commit message (`feat(api): add incident list and context routes`). No commit.
````

</details>

### Session 07: Approval endpoint (CSV + idempotent notes)

- **Goal**: `POST /api/incidents/:id/approve`: server recompute, totals check, idempotent notes, CSV.
- **Files it may touch**: `apps/api/src/routes/approve.ts`, `apps/api/src/approval/**`, `apps/api/src/app.ts`, `apps/api/test/**`
- **Prompt file**: [`prompts/07-approval-api.v1.md`](prompts/07-approval-api.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 07: Approval endpoint (CSV + idempotent notes)

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Architecture in one paragraph", "Notes and idempotency", "CSV export"), `packages/shared/src/dto.ts`, `packages/core/src/` (notes, csv, credits), and `apps/api/src/routes/incidents.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

`POST /api/incidents/:id/approve` recomputes credits on the server, checks totals against the client's, writes one note per included account without duplicates, and returns the CSV.

## Do

1. `apps/api/src/routes/approve.ts`:
   - Parse body with the shared schema. Fetch a **fresh** context (bypass cache).
   - Refuse if the incident is not resolved (409 `INCIDENT_NOT_RESOLVED`).
   - `computeCredits(context, policy, now)`, drop `excludedAccountIds`, compare totals by currency with `expectedTotalsByCurrency`; mismatch → 409 `TOTALS_MISMATCH` with server totals.
   - `runNumber = 1` for now; `runRef = runRef(incidentId, 1)`.
   - For each included account with a total > 0: list its notes; if any note content contains `Ref: <runRef>`, status `already-existed`; else `createAccountNote` with `buildNoteHtml`. Concurrency 4. A failure on one account doesn't stop the others; status `failed` with a short message (no stack, no key).
   - Return `{ runRef, csv: buildCsv(...), csvFileName, notes }`.
2. Keep the note-writing loop in its own module (`apps/api/src/approval/write-notes.ts`) so E1 can reuse it with a different `runRef`.
3. Tests with `app.inject` and a fake `DataSource` that records calls:
   - first approval creates N notes; second identical approval creates 0 and reports `already-existed` for all;
   - one account failing → others still created, response lists the failure;
   - excluded accounts get no note and no CSV row;
   - totals mismatch → 409, no note written;
   - ongoing incident → 409;
   - CSV header matches SPEC exactly.
4. Manual live check is **not** part of this session (it writes to the sandbox). The human runs it.

## Files you may touch

`apps/api/src/routes/approve.ts`, `apps/api/src/approval/**`, `apps/api/src/app.ts` (register route), `apps/api/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- In mock mode: two identical `curl -X POST` approvals → second response has every note `already-existed`.

Then stop. Summary, uncertainties, proposed commit message (`feat(api): add approval endpoint with csv export and idempotent notes`). No commit.
````

</details>

### Session 08: Web — incident list and review table

- **Goal**: Incident list and review table computed in the browser with exclude toggles and live totals.
- **Files it may touch**: `apps/web/src/**`, `apps/web/test/**`
- **Prompt file**: [`prompts/08-web-review.v1.md`](prompts/08-web-review.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 08: Web — incident list and review table

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Scope → Core" 1–3, "Explanations"), `packages/shared/src/` and `packages/core/src/index.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A user picks an incident and sees the per-account credits computed in the browser by `@oca/core`, with explanations, exclude toggles and live totals. No approval yet.

## Do

1. `apps/web/src/api/client.ts`: typed fetchers for `GET /api/policy`, `GET /api/incidents` and `GET /api/incidents/:id/context`, responses parsed with the shared Zod schemas.
2. `apps/web/src/features/incidents/IncidentList.tsx`: table of incidents (name, status badge, severity, start, end, duration, impacted accounts). Resolved first. Loading, empty and error states. Click → review view (simple client-side routing with URL `?incident=<id>` is enough; no router library needed).
3. `apps/web/src/features/review/`:
   - `useReviewState.ts`: holds `context`, `basePolicy` (the ISP policy from `GET /api/policy`), `policy` (starts as `basePolicy`), `setPolicy`, `excludedAccountIds`, `toggleExcluded`; derives `result = computeCredits(context, policy, now)` with `useMemo`, and `includedTotalsByCurrency`. `setPolicy` and `basePolicy` are unused in this session but exported: E3 depends on them.
   - `ReviewPage.tsx`: header (incident name, window, duration, provisional banner if ongoing), totals bar, `ReviewTable`.
   - `ReviewTable.tsx`: one row per account (name, readable id, credit, short explanation, exclude checkbox), expandable to its subscription lines with the full explanation from `core`. Zero-credit lines are shown greyed with their reason. Excluded rows are visibly struck through and drop out of totals immediately. Render `previouslyCreditedCents`/`deltaCents` columns only when any line has them (E1 fills them).
   - Money formatted with `Intl.NumberFormat` per currency.
4. Keep styling plain and readable: CSS modules, a neutral palette, tabular numbers, sticky totals bar. Accessible: real `<table>`, labelled checkboxes, keyboard expand/collapse.
5. Tests (`@testing-library/react`, fake fetch): list renders and orders; selecting an incident shows rows; toggling exclude updates totals; expanded row shows the explanation text from `core`; error state renders on 502.

## Files you may touch

`apps/web/src/**`, `apps/web/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: open http://localhost:5173, pick the `[JV-POC]` incident, toggle an account, totals change.

Then stop. Summary, uncertainties, proposed commit message (`feat(web): add incident list and credit review table`). No commit.
````

</details>

### Session 09: Web — approval flow

- **Goal**: Approve from the UI: confirmation, CSV download, per-account note status. Core complete.
- **Files it may touch**: `apps/web/src/features/approval/**`, `ReviewPage.tsx`, `apps/web/src/api/client.ts`, `apps/web/test/**`
- **Prompt file**: [`prompts/09-web-approval.v1.md`](prompts/09-web-approval.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 09: Web — approval flow

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Scope → Core" 4, "Notes and idempotency", "CSV export"), `packages/shared/src/dto.ts`, `apps/web/src/features/review/`, and `apps/api/src/routes/approve.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

From the review page, the user approves, downloads the CSV and sees which notes were created, already existed or failed. The core feature is complete after this session.

## Do

1. `apps/web/src/api/client.ts`: `approve(incidentId, body)`; map 409 `TOTALS_MISMATCH` and `INCIDENT_NOT_RESOLVED` to typed errors.
2. `apps/web/src/features/approval/`:
   - `ApproveButton.tsx`: disabled when the incident isn't resolved or nothing is owed. Opens a confirmation dialog summarizing: accounts included, accounts excluded, totals, "this writes a note on N accounts in gaiia".
   - On confirm: POST `{ policy, excludedAccountIds, expectedTotalsByCurrency }`, then trigger the CSV download (`Blob` + object URL, `csvFileName` from the response).
   - `ApprovalResult.tsx`: per-account note status list (created / already existed / failed + message), a "Download CSV again" button, and a "Retry failed notes" action that simply re-approves (idempotency makes it safe; say so in the UI).
   - On `TOTALS_MISMATCH`: show "the incident or account data changed since you loaded it", with a reload button that refetches context with `?fresh=1`.
3. Wire it into `ReviewPage.tsx` with minimal changes (one import, one element).
4. Tests: approve happy path triggers download with the right file name and shows statuses; second approval shows all "already existed"; mismatch shows the reload prompt; button disabled for ongoing incidents.

## Files you may touch

`apps/web/src/features/approval/**`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/api/client.ts`, `apps/web/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: approve the `[JV-POC]` incident → CSV downloads; approve again → every account "already existed".

Then stop. Summary, uncertainties, proposed commit message (`feat(web): add approval flow with csv download and note results`). No commit.
````

</details>

### Session 10: Extension seams

- **Goal**: No-op wiring for E1/E2/E3 so the three can be built in parallel without conflicts.
- **Files it may touch**: see prompt; never `packages/shared/**`
- **Prompt file**: [`prompts/10-extension-seams.v1.md`](prompts/10-extension-seams.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
git diff --exit-code -- packages/shared
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 10: Extension seams

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` (sections E1, E2, E3), `PLAN.md` ("Parallel extensions" and its merge-point table), `packages/shared/src/`, `packages/core/src/index.ts`, `apps/api/src/routes/`, `apps/api/src/approval/`, and `apps/web/src/features/review/`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

Three extensions (E1 runs, E2 notices, E3 policy editor) will next be built **in parallel, in separate worktrees, from the commit you produce**. Add every shared wiring point now, so each extension only fills files it owns and the three branches merge without textual conflicts. Behaviour stays exactly the same.

## Do

1. **E1 seam (runs)**
   - `packages/core/src/runs/index.ts`: `applyPriorRuns(result: CreditResult, priorRuns: CreditRun[]): CreditResult` returning `result` unchanged, and `detectIncidentChanges(incident, latestRun | undefined): IncidentChange[]` returning `[]`. Export `IncidentChange` type from here. Re-export from `packages/core/src/index.ts`.
   - `apps/api/src/extensions/runs/store.ts`: `interface RunStore { listForIncident(incidentId): Promise<CreditRun[]>; nextRunNumber(incidentId): Promise<number>; save(run: CreditRun): Promise<void>; get(runId): Promise<CreditRun | undefined> }` and `createNullRunStore()` (empty list, always 1, save is a no-op).
   - `apps/api/src/extensions/runs/index.ts`: `registerRunsExtension(app, { runStore })` Fastify plugin that registers no routes yet; `createRunStore(env)` returning the null store.
   - Wire it: `buildApp` takes `runStore` (default from `createRunStore`); the context route fills `priorRuns` from `runStore.listForIncident`; the approve route uses `applyPriorRuns`, `runStore.nextRunNumber` for the `runRef`, and calls `runStore.save(run)` after notes are written. The web `useReviewState` applies `applyPriorRuns(result, context.priorRuns)`.
   - `apps/web/src/features/runs/RunsPanel.tsx`: `({ context, result }) => null`. Rendered once in `ReviewPage`, above the table.
2. **E2 seam (notices)**
   - `packages/core/src/notices/index.ts`: `draftNotices(context, result): Notice[]` returning `[]`. Re-exported from core.
   - `apps/web/src/features/notices/NoticesPanel.tsx`: `({ context, result, excludedAccountIds }) => null`. Rendered once in `ReviewPage`, below the table.
3. **E3 seam (policy editor)**
   - `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx`: `({ policy, basePolicy, onChange }) => null`, wired to `useReviewState`'s `policy` / `basePolicy` / `setPolicy`. Rendered once in `ReviewPage`, next to the totals bar.
4. `ReviewPage.tsx` must end up with all three panels in place, so no extension edits it.
5. Tests: approval still writes notes with `R1` refs via the null store; `priorRuns` is `[]`; the three panels render nothing; existing tests still pass unchanged.
6. Append a short "Extension ownership" section to `CLAUDE.md` that copies the ownership table from `PLAN.md`.

## Files you may touch

`packages/core/src/runs/**`, `packages/core/src/notices/**`, `packages/core/src/index.ts`, `apps/api/src/extensions/**`, `apps/api/src/app.ts`, `apps/api/src/routes/**`, `apps/api/src/approval/**`, `apps/web/src/features/{runs,notices,policy-editor}/**`, `apps/web/src/features/review/**`, tests, `CLAUDE.md` (append only). Do **not** change `packages/shared` types: if one is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat` shows no change to `packages/shared/`.
- App behaviour in `pnpm dev:mock` is identical to before.

Then stop. Summary, uncertainties, proposed commit message (`refactor: add extension seams for runs, notices and policy editor`). No commit.
````

</details>

### Session 11a (E1): Credit runs and recalculation

- **Goal**: E1: persist runs in SQLite, detect incident changes, credit only deltas, view past runs.
- **Files it may touch**: `packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**`
- **Prompt file**: [`prompts/11a-credit-runs.v1.md`](prompts/11a-credit-runs.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
{ git diff --name-only; git ls-files -o --exclude-standard; } | grep -vE '^(packages/core/src/runs|apps/api/src/extensions/runs|apps/web/src/features/runs)/' ; test $? -eq 1
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 11a (E1): Credit runs and recalculation

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Extension ownership"), `SPEC.md` section "E1 — Credit runs and recalculation" and "Decisions" item 10, `packages/core/src/runs/`, `apps/api/src/extensions/runs/`, `apps/web/src/features/runs/`.

You run **in parallel** with sessions 11b (notices) and 11c (policy editor) in other worktrees. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

Every approval is saved as a credit run. When the incident changes after a run, the app shows what changed and credits only the difference still owed. Past runs are viewable.

## Do

1. `packages/core/src/runs/`: implement `applyPriorRuns` (fills `previouslyCreditedCents` and `deltaCents` per line; `deltaCents = max(0, creditCents − previously credited for that subscription)`; account and currency totals become delta totals; over-credit is kept as information on the line) and `detectIncidentChanges` (window start/end moved, accounts added/removed, each with old and new values). Exhaustive tests, including: `resolvedAt` moved 1 day later → delta equals exactly the extra days; incident shortened → delta 0 and over-credit reported; account added → full amount; account excluded in run 1 → full amount in run 2; three successive runs.
2. `apps/api/src/extensions/runs/`:
   - `sqlite-store.ts`: `RunStore` on `node:sqlite` (`DatabaseSync`), file from `RUNS_DB_PATH` (default `data/credit-runs.sqlite`, create the folder). Tables `credit_runs` and `credit_run_lines`; a run and its lines are written in one transaction. Schema created on startup with `CREATE TABLE IF NOT EXISTS`. Rows parsed with the shared Zod schemas on read.
   - `createRunStore(env)` returns the SQLite store (tests use `:memory:`).
   - Routes in `registerRunsExtension`: `GET /api/incidents/:id/runs` → `CreditRunSummary[]`, `GET /api/runs/:runId` → `CreditRun`.
   - Tests: store round-trip, transaction rollback on a failing line insert, `nextRunNumber`, routes via `app.inject`, and an approval → change window in the fake data source → approval again flow producing `R2` notes with only the delta.
3. `apps/web/src/features/runs/`: `RunsPanel` shows a change banner (from `detectIncidentChanges(context.incident, latest run)`) with old → new values, and a collapsible list of past runs (number, date, total, policy summary). Clicking a run opens a read-only view of its lines. Add the fetchers it needs **inside this folder** (`runs-api.ts`), not in the shared client.
4. Tests for the panel: no runs → renders nothing; changed window → banner text; run list → opens a run.

## Files you may touch

`packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**`, and tests under those folders. **No new dependencies.** Do not edit `packages/shared`, `ReviewPage.tsx`, `ReviewTable.tsx`, the approve route or `app.ts`; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat` touches only the folders above.
- `pnpm dev:mock`: approve, edit `fixtures/context-<id>.json` locally to push `resolvedAt` one day later (revert after), reload with `?fresh=1` → banner + delta column; approve → `R2` notes. Report what you saw.

Then stop. Summary, uncertainties, proposed commit message (`feat(runs): persist credit runs and credit only deltas on recalculation`). No commit.
````

</details>

### Session 11b (E2): Customer notices

- **Goal**: E2: draft per-account notices by channel preference, preview only.
- **Files it may touch**: `packages/core/src/notices/**`, `apps/web/src/features/notices/**`
- **Prompt file**: [`prompts/11b-customer-notices.v1.md`](prompts/11b-customer-notices.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
{ git diff --name-only; git ls-files -o --exclude-standard; } | grep -vE '^(packages/core/src/notices|apps/web/src/features/notices)/' ; test $? -eq 1
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 11b (E2): Customer notices

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Extension ownership"), `SPEC.md` section "E2 — Customer notices" and "Decisions" item 11, `packages/core/src/notices/`, `apps/web/src/features/notices/`.

You run **in parallel** with sessions 11a (runs) and 11c (policy editor) in other worktrees. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

Draft a per-account notice stating the credit and the outage it covers, choose the channel from communication preferences, skip opted-out customers. Preview only; nothing is sent.

## Do

1. `packages/core/src/notices/`: implement `draftNotices(context, result)`:
   - one `Notice` per account with a credit > 0 (use `deltaCents` when present, so it stays right after E1 merges);
   - channel: email if `communicationPreferences.email` and an email exists; else SMS if `communicationPreferences.sms` and a mobile number exists; else `skipped` with reason `opted-out` or `no-contact-point`;
   - if `result.policy.noticeRequiredContactSubscription` is set and the primary contact's `communicationTypeSubscriptions` doesn't include it → `skipped`, reason `opted-out`;
   - email: subject `Service credit for the <date> outage`, short plain-text body with the account name, outage window in plain words, amount, and "applied to your next invoice"; SMS: one message ≤ 160 characters with the same facts;
   - pure, deterministic, no clock. Tests: each channel branch, the contact-subscription setting on and off, SMS length limit with a long account name (truncate the name, never the amount), zero-credit accounts get nothing, delta used when present.
2. `apps/web/src/features/notices/NoticesPanel.tsx`: section "Customer notices (preview — nothing is sent)". Counts by channel, a list with a channel badge per account, click to preview the full message. Excluded accounts are not listed. Tests for counts, preview and exclusion.

## Files you may touch

`packages/core/src/notices/**`, `apps/web/src/features/notices/**`, and tests under those folders. **No new dependencies.** Do not edit `packages/shared`, `ReviewPage.tsx`, or any API file; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat` touches only the folders above.
- `pnpm dev:mock`: the `[JV-POC]` incident shows email, SMS and skipped notices.

Then stop. Summary, uncertainties, proposed commit message (`feat(notices): draft customer credit notices by channel preference`). No commit.
````

</details>

### Session 11c (E3): Policy editor with live preview

- **Goal**: E3: edit policy values with instant recompute of credits and totals.
- **Files it may touch**: `apps/web/src/features/policy-editor/**`
- **Prompt file**: [`prompts/11c-policy-editor.v1.md`](prompts/11c-policy-editor.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
{ git diff --name-only; git ls-files -o --exclude-standard; } | grep -vE '^apps/web/src/features/policy-editor/' ; test $? -eq 1
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 11c (E3): Policy editor with live preview

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Extension ownership"), `SPEC.md` sections "Policy values", "Where the policy lives" and "E3 — Policy editor with live preview", `packages/shared/src/policy.ts`, `apps/web/src/features/policy-editor/`, `apps/web/src/features/review/useReviewState.ts`.

You run **in parallel** with sessions 11a (runs) and 11b (notices) in other worktrees. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

Edit every policy value in the UI and see per-account credits and totals update immediately, before approving.

## Do

1. `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx` (+ small components in the same folder): a collapsible "Credit policy" panel with
   - number input for `minimumOutageHours` (0–72, step 0.5), labelled as applying to each subscription's affected time;
   - toggles for `roundUpToWholeDays` and `capAtOneBillingPeriod`;
   - checkbox groups for creditable payment strategies, product types and category types (values from the shared enums);
   - select for the no-billing-period fallback;
   - text input for `noticeRequiredContactSubscription` (empty = none);
   - "Reset to ISP policy" and a "modified" badge when it differs from `basePolicy`.
2. Validate with the shared `CreditPolicy` Zod schema. Invalid input shows an inline error and does **not** call `onChange`; valid changes call `onChange` on every edit (the review recomputes in the browser, no debounce needed at this size).
3. Tests: changing the minimum to 100h makes the review totals drop to 0 (render the panel together with the real `useReviewState` and `ReviewTable` in the test); unchecking `INTERNET_PLAN` zeroes internet lines; invalid value shows an error and keeps the last valid policy; reset restores `basePolicy` (use a base policy different from `DEFAULT_POLICY` in that test).

## Files you may touch

`apps/web/src/features/policy-editor/**` and tests under it. **No new dependencies.** Do not edit `packages/shared`, `useReviewState.ts`, `ReviewPage.tsx` or any API file; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat` touches only `apps/web/src/features/policy-editor/`.
- `pnpm dev:mock`: changing the minimum outage hours updates totals instantly; approval sends the edited policy (check the request body in the network tab or a test).

Then stop. Summary, uncertainties, proposed commit message (`feat(web): add policy editor with live credit preview`). No commit.
````

</details>

### Session 12: Merge the three extensions

- **Goal**: Resolve merge conflicts between E1/E2/E3 (human runs the merges) and add cross-extension integration tests.
- **Files it may touch**: conflicted files, `apps/*/test/integration/**`, extension folders, `ReviewPage.tsx`, `useReviewState.ts`
- **Prompt file**: [`prompts/12-merge-extensions.v1.md`](prompts/12-merge-extensions.v1.md)
- **Acceptance**:

```sh
! git grep -nE '^(<<<<<<<|=======|>>>>>>>)'
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 12: Merge the three extensions

Outage Credit Assistant POC. Read `CLAUDE.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either: the human runs every `git merge` and every commit). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Context

Sessions 11a (E1 runs), 11b (E2 notices) and 11c (E3 policy editor) were built in parallel from the same commit, each committed by the human on its own branch. The human merges them into `main` one at a time with `git merge --no-ff <branch>`. You are started in one of two states; check with `git status`:

- **A merge is in progress with conflicts** (`git status` shows "You have unmerged paths"): resolve them.
- **No merge in progress** (all three branches already merged): do the integration pass only.

## Do

1. If a merge is in progress:
   - List conflicted files. For each, read both sides and the merge base (`git show :1:<path>`, `:2:`, `:3:`) and keep **both** extensions' behaviour. Never drop one side to make it compile.
   - Expected conflict spots are listed in PLAN.md's merge-point table. Anything outside that table: explain why it happened in your summary.
   - `git add` the resolved files (staging is allowed; committing is not). Then stop and tell the human to run `git commit` to conclude the merge, then merge the next branch and rerun this session if it conflicts.
2. Integration pass (always, after resolving or when nothing conflicts):
   - The three features work together: an edited policy (E3) flows into notices (E2) and into the saved run (E1); notices use `deltaCents` after a recalculation (E1 + E2); the approve request carries the edited policy and the run stores it.
   - Add one integration test per pair above (web tests with a fake API, or API tests via `app.inject`) in `apps/web/test/integration/` and `apps/api/test/integration/`.
   - Fix integration bugs in the smallest place possible. List every non-test file you change and why.
3. Re-read the diff for dead seams: stub code from session 10 that's now unused must be gone.

## Files you may touch

Conflicted files; `apps/web/test/integration/**`; `apps/api/test/integration/**`; for integration fixes, any file under the three extensions' folders plus `ReviewPage.tsx` and `useReviewState.ts`. Nothing else without explaining why.

## Acceptance

- No conflict markers: `git grep -nE '^(<<<<<<<|=======|>>>>>>>)'` returns nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: edit policy → totals and notices change → approve → run 1 listed → change fixture window → banner + deltas → approve → run 2 notes only for the delta.

Then stop. Summary (state you found, conflicts and how you resolved each), uncertainties, proposed commit message (`chore: merge extensions e1, e2 and e3` for a merge commit, or `test: add cross-extension integration tests` for the integration pass). No commit.
````

</details>

### Session 13: README and prompting journal

- **Goal**: README (setup, mock mode, scope & priorities, cuts, next steps) and final prompting journal.
- **Files it may touch**: `README.md`, `prompts/README.md`, `docs/screenshot.png`
- **Prompt file**: [`prompts/13-docs.v1.md`](prompts/13-docs.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 13: README and prompting journal

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md`, `PLAN.md`, `prompts/README.md`, every file in `prompts/`, and `git log --oneline`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A README a reviewer can follow in five minutes, and a finished prompting journal.

## Do

1. `README.md`, sections in this order:
   - What it is (3 sentences) and a screenshot placeholder line the human replaces (`![Review screen](docs/screenshot.png)`).
   - **Quick start**: prerequisites (Node ≥ 22.13, pnpm), `pnpm install`, `cp .env.example .env` + key, `pnpm dev`. Single command once installed.
   - **Mock mode**: `pnpm dev:mock`, what the fixtures contain, how they were produced (`pnpm seed`).
   - How it works: the architecture paragraph from SPEC.md and a small ASCII diagram (web ↔ api ↔ gaiia/fixtures, core shared by both).
   - The credit policy in one table + link to SPEC.md worked examples.
   - **Scope & priorities**: core first, then E1 → E2 → E3, and why that order.
   - **What was cut and why**: from SPEC.md out-of-scope plus anything dropped during the build (check `prompts/README.md` and git log; don't invent).
   - **What I would do next**: 5–8 concrete items (e.g. real credit mutation, policy per tenant, open questions still unanswered).
   - How it was built: one paragraph on the one-prompt-per-session workflow, link to `prompts/README.md`.
   - Commands table (copy from CLAUDE.md).
2. `prompts/README.md`: fill the summary table (session, versions tried, one-shot yes/no, lesson) from the journal entries. Keep every entry; only add the table and fix inconsistencies. Write a closing "Lessons" section of 3–6 bullets drawn from the entries, not generic advice.
3. Check every command in the README actually works (`pnpm dev:mock` starts, `pnpm test` passes). Report anything that doesn't.

## Files you may touch

`README.md`, `prompts/README.md`, `docs/screenshot.png` (only if you can produce one; otherwise leave the placeholder).

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Every relative link in `README.md` resolves to an existing file.
- `prompts/README.md` has one table row per session that was run.

Then stop. Summary, uncertainties, proposed commit message (`docs: add readme and finalize prompting journal`). No commit.
````

</details>
