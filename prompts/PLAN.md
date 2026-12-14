> **Archive:** This is the full archive of session prompts and their original plan.
> Start with the [README](README.md) for a short guide to the app.
> See the [journal summary](prompts/README.md) for the story of the build.

# PLAN

Ordered sessions after session 00. One prompt, one fresh session, one commit. The session's agent makes that commit on its own branch; the human reviews it; on "accept" the orchestrator merges it into `main` and pushes. Each prompt below is also saved as `prompts/NN-slug.v1.md`; the file is the source of truth (see `prompts/JOURNAL.md` for the versioning rule). `prompts/ORCHESTRATOR.md` explains how a coordinator thread runs them.

**Workflow rule for every session:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`. Each session yields one commit of about ≤ 300 hand-written lines (lockfiles, generated code, fixture JSON and test files like `*.test.ts` / `*.test.tsx` don't count), made by the session's agent after the review loop. It stops with `git show --stat HEAD`, what the reviews changed, and uncertainties.

## Order and dependencies

```
01 scaffold
 └─ 02 shared domain + policy
     └─ 03 shared contracts + core stubs
         └─ 04 credit rules
             ├─ core track: 05 compute → 06 explanations → 07 note + csv builders
             └─ data track: 08 gaiia client → 09 live data source → 10 mock data source
                            → 11 seed A → 12 seed customers → 13 seed B → 14 fixtures
                 └─ 15 app factory + policy (needs both tracks)
                     └─ 16 incident routes
                         ├─ approval track: 17 note writer → 18 approval endpoint
                         └─ web track:      19 incident list → 20 review state → 21 review table
                             └─ 22 web approve (needs both tracks)
                                 └─ 23 approval result                ← core feature complete
                                     └─ 23a UI foundation (Tailwind, dark mode) → 23b restyle review + approval
                                         → 23c review table UX → 23d approval wording, search, sort
                                         ∥ 23e seed --reset-notes
                                         → 23f review header, totals and dialog polish
                                         → 23g table toolbars and $0 accounts
                                         → 23h quieter badges (∥ 24)
                                         → 23i core hardening → 23j api hardening; ∥ 23k dev fixes; ∥ 23l more seed incidents
                                         → 23m parse gaiia responses (item 1 of 23j, split out)
                                     └─ 24 run deltas → 25 notice drafts → 26 run store
                                         └─ 27 api seams → 28 web seams
                                             ├─ 29a E1 credit runs      ┐
                                             ├─ 29b E2 customer notices ├─ parallel worktrees, same base commit
                                             └─ 29c E3 policy editor    ┘
                                                 └─ 30 resolve (only if a cherry-pick conflicts)
                                                     └─ 33a notice templates + shorter explanations (human redesign)
                                                         ├─ 33b saved policies + notices on approve (api) ┐
                                                         ├─ 33c review tabs + editable notices (web)      ├─ parallel
                                                         └─ 33d account rows + hover details (web)        ┘
                                                             ├─ 33e policy dialog                        ┐ parallel
                                                             └─ 33f approval steps + notices polish      ┘
                                                                 ├─ 33g simpler account rows             ┐ parallel
                                                                 ├─ 33h notices table + Approve on top   ├ parallel
                                                                 └─ 33i policy dialog hierarchy          ┘
                                                                     └─ 33j one totals bar above the tabs
                                                                         ├─ 33k default policy = config file ┐ parallel
                                                                         └─ 33l sticky totals bar            ┘
                                                     └─ 31 integration pass
                                                         └─ 32 docs
```

| # | Session | Prompt file | Depends on | Parallel with |
|---|---|---|---|---|
| 01 | Monorepo scaffold | `01-scaffold.v1.md` | 00 | — |
| 02 | Shared domain and policy schemas | `02-shared-domain-policy.v1.md` | 01 | — |
| 03 | Credit result, API contracts and core contract | `03-shared-contracts.v1.md` | 02 | — |
| 04 | Credit rules: window, period, price, eligibility | `04-credit-rules.v1.md` | 03 | — |
| 05 | Credit computation | `05-credit-compute.v1.md` | 04 | 08–14 |
| 06 | Plain-language credit explanations | `06-credit-explanations.v1.md` | 05 | 08–14 |
| 07 | Note and CSV builders | `07-notes-csv.v1.md` | 06 | 08–14 |
| 08 | gaiia GraphQL client | `08-gaiia-client.v1.md` | 04 | 05–07 |
| 09 | gaiia mappers and live data source | `09-live-datasource.v1.md` | 08 | 05–07 |
| 10 | Mock data source and selection | `10-mock-datasource.v1.md` | 09 | 05–07 |
| 11 | Seed incident A | `11-seed-incident-a.v1.md` | 10 | 05–07 |
| 12 | Seed test customers and subscriptions | `12-seed-customers.v1.md` | 11 | 05–07 |
| 13 | Seed incident B and `--resolve` | `13-seed-incident-b.v1.md` | 12 | 05–07 |
| 14 | Offline fixtures and note storage check | `14-fixtures.v1.md` | 13 | 05–07 |
| 15 | App factory and ISP credit policy | `15-api-policy.v1.md` | 07, 14 | — |
| 16 | Incident read routes | `16-api-incidents.v1.md` | 15 | — |
| 17 | Idempotent note writer | `17-note-writer.v1.md` | 16 | 19–21 |
| 18 | Approval endpoint | `18-approval-api.v1.md` | 17 | 19–21 |
| 19 | Web: API client and incident list | `19-web-incidents.v1.md` | 16 | 17–18 |
| 20 | Web: review state, header and totals | `20-web-review-state.v1.md` | 19 | 17–18 |
| 21 | Web: credit review table | `21-web-review-table.v1.md` | 20 | 17–18 |
| 22 | Web: approve action and CSV download | `22-web-approve.v1.md` | 18, 21 | — |
| 23 | Web: approval results and stale data | `23-web-approval-result.v1.md` | 22 | — |
| 23a | UI foundation with Tailwind | `23a-ui-foundation.v1.md` | 23 | — |
| 23b | Restyle review and approval screens | `23b-ui-review-approval.v1.md` | 23a | — |
| 23c | Review table that reads at a glance | `23c-review-table-ux.v1.md` | 23b | 23e |
| 23d | Clear approval wording, search and sort | `23d-approval-copy-search-sort.v1.md` | 23c | 23e |
| 23e | Reset approval notes for repeat testing | `23e-seed-reset-notes.v1.md` | 23b | 23c, 23d |
| 23f | Review header, totals and dialog polish | `23f-review-header-polish.v1.md` | 23d | — |
| 23g | Table toolbars and $0 accounts | `23g-table-toolbar-zero-credit.v1.md` | 23f | — |
| 23h | Quieter badges | `23h-quieter-badges.v1.md` | 23g | 24 |
| 23i | Core hardening: totals, CSV safety, warnings | `23i-core-hardening.v1.md` | 27 | 23k, 23l |
| 23j | API hardening: tolerant data, clearer errors, policy edits | `23j-api-hardening.v1.md` | 23i | 23k, 23l |
| 23k | Small dev-experience fixes | `23k-dev-experience.v1.md` | 27 | 23i, 23j, 23l |
| 23l | Seed more test incidents on existing accounts | `23l-seed-more-incidents.v1.md` | 27 | 23i, 23j, 23k |
| 23m | Parse gaiia responses instead of casting them | `23m-gaiia-client-parse.v1.md` | 23j | — |
| 24 | E1 groundwork: credit deltas against prior runs | `24-run-deltas.v1.md` | 23e, 23g | — |
| 25 | E2 groundwork: draft customer notices | `25-notice-drafts.v1.md` | 24 | — |
| 26 | E1 groundwork: run store and run routes | `26-run-store.v1.md` | 25 | — |
| 27 | Extension seams: API | `27-api-seams.v1.md` | 26 | — |
| 28 | Extension seams: web | `28-web-seams.v1.md` | 27, 23k, 23l, 23m | — |
| 29a | E1: credit runs and recalculation | `29a-credit-runs.v1.md` | 28 | 29b, 29c |
| 29b | E2: customer notices panel | `29b-customer-notices.v1.md` | 28 | 29a, 29c |
| 29c | E3: policy editor with live preview | `29c-policy-editor.v1.md` | 28 | 29a, 29b |
| 30 | Resolve a conflicting extension | `30-merge-extensions.v1.md` | 29a, 29b, 29c; only if a merge conflicts | — |
| 33a | Notice templates, notice in notes, shorter explanations | `33a-notices-explain-core.v1.md` | 29a, 29b, 29c | — |
| 33b | Saved policies and notices on approve (API) | `33b-api-policy-notices.v1.md` | 33a | 33c, 33d |
| 33c | Review tabs and editable notices | `33c-web-review-tabs.v1.md` | 33a | 33b, 33d |
| 33d | Account rows: plans, credited time, hover details | `33d-web-account-rows.v1.md` | 33a | 33b, 33c |
| 33e | Policy settings dialog | `33e-web-policy-dialog.v1.md` | 33b, 33c, 33d | 33f |
| 33f | Approval steps, already-credited totals, notices polish | `33f-web-approval-steps.v1.md` | 33b, 33c, 33d | 33e |
| 33g | Simpler account rows | `33g-web-account-rows-simpler.v1.md` | 33e, 33f | 33h, 33i |
| 33h | Notices table, placeholder sidebar, Approve on top | `33h-web-notices-table.v1.md` | 33e, 33f | 33g, 33i |
| 33i | Policy dialog visual hierarchy | `33i-web-policy-dialog-hierarchy.v1.md` | 33e, 33f | 33g, 33h |
| 33j | One totals bar above the tabs | `33j-web-action-bar.v1.md` | 33g, 33h, 33i | — |
| 33k | The default policy is the config file | `33k-default-policy-in-config.v1.md` | 33j | 33l |
| 33l | Pin the totals bar while scrolling | `33l-web-sticky-totals.v1.md` | 33j | 33k |
| 31 | Cross-extension integration pass | `31-integration.v1.md` | 33k, 33l | — |
| 32 | README and prompting journal | `32-docs.v1.md` | 31 | — |
| 34 | Reset test data from the UI | `34-reset-test-data.v1.md` | 32 | — |

Optional parallel tracks: core 05–07 ∥ data 08–14, and approval 17–18 ∥ web 19–21. They touch disjoint folders. Within a track, sessions run in order. Run the tracks sequentially if you prefer simpler reviews. 04 runs before both tracks because it may change `pnpm-lock.yaml`, and 08 may too.

Sessions 11–14 write to the gaiia sandbox (`[JV-POC]` records only).

## Parallel extensions

Each extension would exceed one commit on its own, so its pure logic and storage land first: 24 (E1 deltas), 25 (E2 notice drafts), 26 (E1 run store and routes). Then 27–28 put every shared wiring point in place: the run store and `applyPriorRuns` in the API routes, `applyPriorRuns` in the review state, and the three panels already rendered in `ReviewPage`. Each extension then only fills folders it owns. All three branch from the same `main` commit, right after session 28's merge. None may add dependencies, so `pnpm-lock.yaml` stays untouched.

### Ownership

| Extension | Owns (may edit) | Must not edit |
|---|---|---|
| E1 runs (29a) | `packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**` | `packages/shared/**`, `ReviewPage.tsx`, `ReviewTable.tsx`, approve route, `app.ts` |
| E2 notices (29b) | `packages/core/src/notices/**`, `apps/web/src/features/notices/**` | `packages/shared/**`, `ReviewPage.tsx`, all of `apps/api` |
| E3 policy editor (29c) | `apps/web/src/features/policy-editor/**` | `packages/shared/**`, `useReviewState.ts`, `ReviewPage.tsx`, all of `apps/api` |

### Expected merge points

The orchestrator cherry-picks each extension onto `main` on its "accept" (the first one fast-forwards). With the ownership above, the three should apply cleanly. If one conflicts, the orchestrator aborts it and runs session 30, once per conflicting branch. The places where a conflict can still appear, and how to resolve each:

| File | Why it might conflict | Resolution |
|---|---|---|
| `packages/core/src/index.ts` | An extension adds an export next to the groundwork re-exports. | Keep all exports. |
| `apps/web/src/features/review/ReviewPage.tsx` | An extension needed layout changes despite the rule. | Keep all three panels; take the layout change only if it doesn't move another panel. |
| `packages/shared/src/*.ts` | An extension found a missing field (it should have stopped and reported instead). | Add the union of fields; re-run all tests. |
| `AGENTS.md` | An extension documented itself. | Keep both paragraphs. |

Semantic merge points (no textual conflict, but behaviour must be checked in session 31): E3's edited policy → E1's saved run and E2's notices; E1's `deltaCents` → E2's notice amounts.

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

### Session 02: Shared domain and policy schemas

- **Goal**: Domain and policy Zod schemas in `@oca/shared`, with `DEFAULT_POLICY` and `mergePolicy`.
- **Files it may touch**: `packages/shared/**`
- **Prompt file**: [`prompts/02-shared-domain-policy.v1.md`](prompts/02-shared-domain-policy.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 03: Credit result, API contracts and core contract

- **Goal**: Credit-result and API contract types in `@oca/shared`; core function signatures as stubs.
- **Files it may touch**: `packages/shared/**`, `packages/core/**`
- **Prompt file**: [`prompts/03-shared-contracts.v1.md`](prompts/03-shared-contracts.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 04: Credit rules: window, period, price, eligibility

- **Goal**: Pure building blocks of the credit engine, table-tested, with the core coverage gate.
- **Files it may touch**: `packages/core/**`, `pnpm-lock.yaml` (coverage provider only)
- **Prompt file**: [`prompts/04-credit-rules.v1.md`](prompts/04-credit-rules.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm --filter @oca/core test -- --coverage   # >= 95% lines in src/credits
! grep -rE 'Date\.now|new Date\(\)|process\.env|fetch\(' packages/core/src --include='*.ts' --exclude='*.test.ts'
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 05: Credit computation

- **Goal**: `computeCredits` with every SPEC worked example as a test.
- **Files it may touch**: `packages/core/**`
- **Prompt file**: [`prompts/05-credit-compute.v1.md`](prompts/05-credit-compute.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm --filter @oca/core test -- --coverage   # >= 95% lines in src/credits
! grep -rE 'Date\.now|new Date\(\)|process\.env|fetch\(' packages/core/src --include='*.ts' --exclude='*.test.ts'
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 06: Plain-language credit explanations

- **Goal**: One plain-English sentence per credit line, shared by UI, CSV and notes.
- **Files it may touch**: `packages/core/**`
- **Prompt file**: [`prompts/06-credit-explanations.v1.md`](prompts/06-credit-explanations.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm --filter @oca/core test -- --coverage   # >= 95% lines in src/credits
! grep -rE 'Date\.now|new Date\(\)|process\.env|fetch\(' packages/core/src --include='*.ts' --exclude='*.test.ts'
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 07: Note and CSV builders

- **Goal**: `runRef`, `buildNoteHtml` and `buildCsv`, exactly as SPEC describes.
- **Files it may touch**: `packages/core/**`
- **Prompt file**: [`prompts/07-notes-csv.v1.md`](prompts/07-notes-csv.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
! grep -rE 'Date\.now|new Date\(\)|process\.env|fetch\(' packages/core/src --include='*.ts' --exclude='*.test.ts'
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 08: gaiia GraphQL client

- **Goal**: Typed gaiia client: operations, codegen, rate limits, errors, pagination.
- **Files it may touch**: `apps/api/src/gaiia/**` (not mappers), `apps/api/codegen.ts`, `apps/api/package.json`, `pnpm-lock.yaml`
- **Prompt file**: [`prompts/08-gaiia-client.v1.md`](prompts/08-gaiia-client.v1.md)
- **Acceptance**:

```sh
pnpm codegen && git diff --exit-code apps/api/src/gaiia/generated
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 08: gaiia GraphQL client

Outage Credit Assistant POC. Read `CLAUDE.md`, then all of `docs/api-notes.md` (pagination limits, rate limits, error shapes, field locations).

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

A typed, tested gaiia client in `apps/api`. No mappers, data sources or routes yet.

## Do

1. `apps/api/src/gaiia/operations/*.graphql`: `ListIncidents`, `IncidentWithImpactedAccounts`, `AccountForCredit` (see the example in api-notes), `AccountNotes`, `CreateNote`. Run `pnpm codegen`. Remove the `Ping` placeholder.
2. `apps/api/src/gaiia/client.ts`: `createGaiiaClient({ apiKey, endpoint, fetch })` → `request(document, variables)`.
   - Sends `X-Gaiia-Api-Key`. Never includes the key in thrown errors or logs.
   - On `RATE_LIMITED` (GraphQL error extension), waits until `extensions.retryAt` (cap 30s) and retries once. No blind retries on other errors.
   - Throws a typed `GaiiaError { code, message, httpStatus }` for top-level GraphQL errors (`EXCESSIVE_PAGINATION` arrives as HTTP 500 — don't treat it as transient).
3. `apps/api/src/gaiia/paginate.ts`: generic helper looping `first`/`after` until `hasNextPage` is false. Respect the per-field max (250 top level, 100 for `Account.billingSubscriptions`).
4. Tests with a fake `fetch` (no network): pagination across 3 pages, `RATE_LIMITED` then success, `EXCESSIVE_PAGINATION` surfaces as `GaiiaError`, API key absent from every error message.

## Files you may touch

`apps/api/src/gaiia/client.ts`, `apps/api/src/gaiia/paginate.ts`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, colocated tests, `apps/api/codegen.ts`, `apps/api/package.json` (deps only), `pnpm-lock.yaml`. Not `packages/**`, not `fixtures/`.

## Acceptance

- `pnpm codegen` produces no diff after your last run.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add gaiia graphql client with pagination and rate limits`.
````

</details>

### Session 09: gaiia mappers and live data source

- **Goal**: Mappers to shared domain types, the `DataSource` interface and its live implementation.
- **Files it may touch**: `apps/api/src/gaiia/mappers.ts`, `apps/api/src/datasource/**`
- **Prompt file**: [`prompts/09-live-datasource.v1.md`](prompts/09-live-datasource.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 09: gaiia mappers and live data source

Outage Credit Assistant POC. Read `CLAUDE.md`, `docs/api-notes.md`, `packages/shared/src/domain.ts` and `packages/shared/src/dto.ts`, and `apps/api/src/gaiia/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Map gaiia responses to `@oca/shared` domain types and read them through a `DataSource` interface. This session adds the live (gaiia) implementation; the mock comes next.

## Do

1. `apps/api/src/gaiia/mappers.ts`: generated types → `@oca/shared` domain types. Parse the result through the shared Zod schemas (no `as` casts). Unknown enum strings must not fail the mapper; they go through the schemas' `'UNKNOWN'` / `'OTHER'` fallback. The mapper also does the cross-field checks the schemas don't: a subscription whose account isn't in the incident's accounts, `resolvedAt` before `startedAt`, status `RESOLVED` with no `resolvedAt`. Decide per case whether to drop the record or fail with an error that names the record and the problem; list the decisions in your summary.
2. `apps/api/src/datasource/types.ts`:
   ```ts
   interface DataSource {
     listIncidents(): Promise<IncidentSummary[]>;
     getIncidentContext(incidentId: string): Promise<IncidentContext>;
     listAccountNotes(accountId: string): Promise<{ id: string; content: string }[]>;
     createAccountNote(accountId: string, html: string): Promise<{ id: string }>;
   }
   ```
3. `apps/api/src/datasource/live.ts`: implements it with the client. `getIncidentContext` fetches the incident, all impacted accounts (paginated), then each account's subscriptions; limit concurrency to 4. An unknown incident throws an error with code `INCIDENT_NOT_FOUND`.
4. Tests with a fake client (no network): mapper of a realistic `AccountForCredit` response (use values shaped like the sandbox: Super 500 5799 USD, a Router, a DISCOUNT); an unknown enum string maps to the fallback; each cross-field check (dropped or failing, as decided); `getIncidentContext` paginates impacted accounts and never runs more than 4 account fetches at once; unknown incident; notes list and create.

## Files you may touch

`apps/api/src/gaiia/mappers.ts`, `apps/api/src/datasource/**`, colocated tests. Not `packages/**`, not `fixtures/`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Optional manual smoke (needs `.env`): a one-off `tsx` call of `live.listIncidents()` lists the two sandbox incidents. Report the result; do not create any data.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add gaiia mappers and live data source`.
````

</details>

### Session 10: Mock data source and selection

- **Goal**: Fixture-backed mock `DataSource` and `createDataSource(env)`.
- **Files it may touch**: `apps/api/src/datasource/**`, `apps/api/test/fixtures/**`
- **Prompt file**: [`prompts/10-mock-datasource.v1.md`](prompts/10-mock-datasource.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 10: Mock data source and selection

Outage Credit Assistant POC. Read `CLAUDE.md` ("Test data", "Secrets"), `apps/api/src/datasource/`, `apps/api/src/config.ts` and `packages/shared/src/dto.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Mock mode reads the same shapes from `fixtures/`, and one function picks live or mock.

## Do

1. `apps/api/src/datasource/mock.ts`: reads `fixtures/*.json` (format: one `incidents.json` with `IncidentSummary[]` and one `context-<incidentId>.json` per incident, plus `notes.json`), validated with Zod. Notes created in mock mode are kept in memory for the process lifetime. Unknown incident → same `INCIDENT_NOT_FOUND` error as live.
2. `fixtures/` doesn't exist yet (the seed sessions create it). Use a small hand-written fixture under `apps/api/test/fixtures/` for tests, and make the mock data source fail with a clear message telling the user to run `pnpm seed` when `fixtures/` is missing.
3. `apps/api/src/datasource/index.ts`: `createDataSource(env)` picks live or mock (same rule as `/api/health`: mock if `DATA_SOURCE=mock` or `GAIIA_API_KEY` is unset).
4. Tests: mock lists incidents and returns a context from the test fixture; an invalid fixture fails with the file name and path; a created note is listed afterwards; the missing-folder message; `createDataSource` picks each mode.

## Files you may touch

`apps/api/src/datasource/**`, `apps/api/test/fixtures/**`, colocated tests. Not `packages/**`, not `fixtures/`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add mock data source and data source selection`.
````

</details>

### Session 11: Seed incident A

- **Goal**: Idempotent `pnpm seed`, part 1: incident A on existing sandbox accounts.
- **Files it may touch**: `scripts/seed.ts`, `scripts/seed/**`, gaiia operations + generated, root `package.json` script
- **Prompt file**: [`prompts/11-seed-incident-a.v1.md`](prompts/11-seed-incident-a.v1.md)
- **Acceptance**:

```sh
pnpm seed && pnpm seed   # second run: no changes
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 11: Seed incident A

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Seeding constraints", "Mutation inputs", "Notes"), `SPEC.md` ("Notes and idempotency", Decision 13), and `apps/api/src/gaiia/`. This writes to the gaiia sandbox. Sessions 12–14 extend the same seed.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`pnpm seed` creates (or finds) incident A, a resolved past outage on existing sandbox accounts. Running it twice changes nothing the second time.

## Do

1. `scripts/seed.ts` (run with `tsx`, reuses the gaiia client from `apps/api/src/gaiia`), with its logic in `scripts/seed/`. Add the operations `CreateIncident`, `UpdateIncident`, `AddImpactedAccounts` to `apps/api/src/gaiia/operations/` and re-run codegen. Every record the seed creates has `[JV-POC]` in its name, and is found again by that exact name on the next run.
2. **Incident A (existing accounts):**
   - Look for the non-archived incident named `[JV-POC] Fiber cut — Riverside node`. If none, create it with `status: RESOLVED`, `severity: HIGH`, a 3-day window in the past (fixed dates, e.g. `2026-11-03T06:00:00Z` → `2026-11-06T06:00:00Z`, so results are stable), and a description saying it's test data.
   - If it exists but its window differs from the seed constants, update it (remember `UpdateIncidentInput.startedAt` is required).
   - Pick 8–12 existing accounts covering: active internet plan, a Router line, a discount line, a cancelled subscription, a pending subscription, a suspended subscription, accounts with `billingPeriodDay` null and non-null, email-only / sms+email / opted-out communication preferences. Select them by querying, not by hard-coded IDs; print why each one was chosen. Add only those not already impacted (all-or-nothing mutation).
3. Print a summary. Never print the API key.
4. Tests: the seed's pure parts (account selection from a fixture list, "already seeded?" decision for the incident, update-needed decision) are unit tested with fake data.
5. Root script `pnpm seed`. Document it in `CLAUDE.md` commands only if the name differs.

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`, root `package.json` (script only), `CLAUDE.md` (commands table, only if the name differs).

## Acceptance

- `pnpm seed` run twice: the second run reports "no changes" for incident A and its impacted accounts.
- `grep -r "$GAIIA_API_KEY" scripts apps` (run in your shell with the env loaded) finds nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (include incident A's id, the chosen accounts with reasons). Commit message: `feat(seed): seed incident a on existing sandbox accounts`.
````

</details>

### Session 12: Seed test customers and subscriptions

- **Goal**: Seed part 2: `[JV-POC]` accounts and subscriptions, with the billing-cycle probe.
- **Files it may touch**: `scripts/seed.ts`, `scripts/seed/**`, gaiia operations + generated
- **Prompt file**: [`prompts/12-seed-customers.v1.md`](prompts/12-seed-customers.v1.md)
- **Acceptance**:

```sh
pnpm seed && pnpm seed   # second run: no changes
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 12: Seed test customers and subscriptions

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Seeding constraints", "Mutation inputs", "Notes"), `SPEC.md` ("Notes and idempotency", Decision 13), and `apps/api/src/gaiia/`. Then `scripts/seed/`. This writes to the gaiia sandbox.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`pnpm seed` also creates (or finds) `[JV-POC]` customers with subscriptions covering the pricing and status cases incident B needs. Running it twice changes nothing the second time.

## Do

1. Add the operations `CreateAccount` and `AssignBillingSubscriptions` (plus any product-version query you need) to `apps/api/src/gaiia/operations/` and re-run codegen.
2. Probe first: create one account `[JV-POC] Seed 01 — Active plan` and assign it one `ACTIVE` internet plan. If that fails with `DISABLED_BILLING_CYCLE_NEEDS_PENDING_STATUS` (see "Seeding constraints"), don't work around it. Never put subscriptions on accounts without the prefix. Keep that account with a `PENDING` subscription, skip the remaining `ACTIVE` cases, and report it.
3. Otherwise create 6–8 accounts named `[JV-POC] Seed NN — <case>`, with `example.com` emails and `+1555000NNNN` phones, a fixed fake address, and a mix of email-only, SMS + email and opted-out preferences. Give them subscriptions, each with `name` `[JV-POC] seed-NN-<case>`, built from existing sandbox product versions (query them, don't hard-code IDs):
   - custom price;
   - discounted price;
   - quantity 2;
   - `customPercent`;
   - `PENDING`;
   - `SUSPENDED`;
   - a Router line;
   - a discount line.
4. Each account and subscription is found again by its exact name on the next run. Add the counts to the summary.
5. Tests: "already seeded?" decisions for accounts and subscriptions, and choosing product versions for each case from a fake list.

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`.

## Acceptance

- `pnpm seed` run twice: the second run reports "no changes" for seeded accounts and subscriptions (and still for incident A).
- `grep -r "$GAIIA_API_KEY" scripts apps` (run in your shell with the env loaded) finds nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (include the created accounts and the billing-cycle probe result). Commit message: `feat(seed): seed test customers and subscriptions`.
````

</details>

### Session 13: Seed incident B and `--resolve`

- **Goal**: Seed part 3: ongoing incident B on the seeded customers, closed by `pnpm seed --resolve`.
- **Files it may touch**: `scripts/seed.ts`, `scripts/seed/**`
- **Prompt file**: [`prompts/13-seed-incident-b.v1.md`](prompts/13-seed-incident-b.v1.md)
- **Acceptance**:

```sh
pnpm seed && pnpm seed   # second run: no changes
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm seed --resolve   # resolves B only once 4h have passed
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 13: Seed incident B and `--resolve`

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Seeding constraints", "Mutation inputs", "Notes"), `SPEC.md` ("Notes and idempotency", Decision 13), and `apps/api/src/gaiia/`. Then `scripts/seed/`. This writes to the gaiia sandbox.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`pnpm seed` also creates (or finds) incident B on the seeded customers, and `pnpm seed --resolve` closes it once it can be credited.

## Do

1. Incident B, `[JV-POC] Seeded customers outage`: `startedAt` = the earliest seeded `activatedAt` minus 2h, so every seeded line is "activated mid-outage". Status `ONGOING`, with all seeded accounts impacted. Use fixed values on re-runs: read them back, never recompute them.
2. `pnpm seed --resolve`: if incident B is still ongoing and at least 4h have passed since it started, set it `RESOLVED` with `resolvedAt` = now. Otherwise print why not and change nothing. The current time is read once in the script entry and passed in.
3. Add incident B to the summary.
4. Tests: `startedAt` derivation, "already seeded?" for incident B and its impacted accounts, and the `--resolve` rule (ongoing and ≥ 4h → resolve; under 4h or already resolved → reason, no change).

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`.

## Acceptance

- `pnpm seed` run twice: the second run reports "no changes" for incidents, seeded accounts, subscriptions and impacted accounts.
- `pnpm seed --resolve` before 4h have passed prints why and changes nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (include both incident ids). Commit message: `feat(seed): seed incident b with a resolve flag`.
````

</details>

### Session 14: Offline fixtures and note storage check

- **Goal**: Seed part 4: fixture snapshot for mock mode, synthetic edge cases, note HTML check.
- **Files it may touch**: `scripts/seed*`, `fixtures/**`, `apps/api/test/**`, `docs/api-notes.md` Notes section
- **Prompt file**: [`prompts/14-fixtures.v1.md`](prompts/14-fixtures.v1.md)
- **Acceptance**:

```sh
pnpm seed && pnpm seed   # second run: no changes
DATA_SOURCE=mock pnpm --filter @oca/api test
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 14: Offline fixtures and note storage check

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Seeding constraints", "Mutation inputs", "Notes"), `SPEC.md` ("Notes and idempotency", Decision 13), and `apps/api/src/gaiia/`. Then `scripts/seed/` and `apps/api/src/datasource/mock.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

After seeding, `pnpm seed` snapshots fixture data for mock mode, and the app runs offline on it. The seed also checks how gaiia stores note HTML.

## Do

1. Verify note HTML storage: create **one** note on the first selected account of incident A containing `[JV-POC] seed check` with an HTML comment, read it back, report whether the comment survived, then delete that note. Add the note operations you need and re-run codegen. Write the finding into `docs/api-notes.md` under "Notes".
2. Fixture snapshot: write `fixtures/incidents.json`, `fixtures/context-<incidentId>.json` for both `[JV-POC]` incidents and the larger existing sandbox incident, and `fixtures/notes.json` (empty array), in exactly the format `apps/api/src/datasource/mock.ts` validates. Personal data: keep sandbox names; replace emails with `customer<N>@example.com` and phones with `+1555000<NNNN>`. No API key anywhere.
3. Synthetic edge-case fixture (Decision 13: covers what the sandbox can't express, mainly timings relative to a past outage): `fixtures/context-synthetic-edge-cases.json` plus its entry in `incidents.json` (incident id `synthetic-edge-cases`), with an incident name ending in `(synthetic)`, covering SPEC worked examples 1–13 (custom price, quantity 2, `customPercent` set, mid-outage activation, activation under 4h before resolution, mid-outage suspension, null billing period). The snapshot step keeps this file and its `incidents.json` entry.
4. Tests: the email/phone scrubbing; the mock data source loads every committed fixture without error.

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `fixtures/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`, `docs/api-notes.md` ("Notes" section only).

## Acceptance

- `pnpm seed` run twice: the second run reports "no changes" for incidents, seeded accounts, subscriptions and impacted accounts, and rewrites identical fixtures.
- `DATA_SOURCE=mock pnpm --filter @oca/api test` passes with the real fixtures.
- `grep -r "$GAIIA_API_KEY" fixtures scripts apps` (run in your shell with the env loaded) finds nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (include the note HTML finding). Commit message: `feat(seed): snapshot offline fixtures for mock mode`.
````

</details>

### Session 15: App factory and ISP credit policy

- **Goal**: `buildApp` factory, per-ISP policy file validated at startup, `GET /api/policy`.
- **Files it may touch**: `apps/api/src/{app,server}.ts`, `apps/api/src/routes/policy.ts`, `apps/api/src/policy/**`, `config/credit-policy.json`
- **Prompt file**: [`prompts/15-api-policy.v1.md`](prompts/15-api-policy.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
curl -s localhost:3001/api/policy   # while pnpm dev:mock runs
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 15: App factory and ISP credit policy

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Policy values", "Where the policy lives"), `packages/shared/src/policy.ts`, and `apps/api/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The API loads the ISP's credit policy at startup, refuses to start on an invalid file, and serves it.

## Do

1. `apps/api/src/app.ts`: a `buildApp({ policy })` factory (so tests inject options), used by `server.ts`. Keep `/api/health`.
2. `config/credit-policy.json`: the full default policy written out, so an ISP sees every key it can change.
3. `apps/api/src/policy/load.ts`: read the file (path overridable with `CREDIT_POLICY_FILE`), parse with `CreditPolicyOverride`, return `mergePolicy(override)`. Missing file → defaults. Invalid file → throw an error naming the file and the bad key; `server.ts` exits with it at startup.
4. `apps/api/src/routes/policy.ts`: `GET /api/policy` → the loaded policy, serialized with the shared schema.
5. Tests: loader with a missing file, a valid partial override, an invalid key; the committed `config/credit-policy.json` equals `DEFAULT_POLICY`; `GET /api/policy` via `app.inject` returns the injected policy.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/policy.ts`, `apps/api/src/policy/**`, `config/credit-policy.json`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock` then `curl -s localhost:3001/api/policy` returns the policy.
- Pointing `CREDIT_POLICY_FILE` at a file with an unknown key makes the API exit with a message naming the key.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): load and serve the isp credit policy`.
````

</details>

### Session 16: Incident read routes

- **Goal**: `GET /api/incidents` and `GET /api/incidents/:id/context`, with error mapping and a short cache.
- **Files it may touch**: `apps/api/src/{app,server}.ts`, `apps/api/src/routes/**`, `apps/api/src/cache/**`
- **Prompt file**: [`prompts/16-api-incidents.v1.md`](prompts/16-api-incidents.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
curl -s localhost:3001/api/incidents   # while pnpm dev:mock runs
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 16: Incident read routes

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Architecture in one paragraph"), `packages/shared/src/dto.ts`, `apps/api/src/app.ts` and `apps/api/src/datasource/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The read endpoints the web app needs, backed by the `DataSource`.

## Do

1. `buildApp` also takes `dataSource`; `server.ts` passes `createDataSource(env)`.
2. `apps/api/src/routes/incidents.ts`:
   - `GET /api/incidents` → `IncidentSummary[]`, resolved first, then by `startedAt` desc.
   - `GET /api/incidents/:id/context` → `IncidentContext & { priorRuns: [] }` (E1 fills `priorRuns` later; keep the field so the contract is stable).
   - Validate params and serialize responses with the `@oca/shared` Zod schemas.
3. Error mapping in one Fastify error handler: unknown incident (`INCIDENT_NOT_FOUND`) → 404 `{ error: "INCIDENT_NOT_FOUND" }`; `GaiiaError` rate limited → 503 with `retryAt`; anything else → 502 `{ error: "UPSTREAM_ERROR" }` with no internal details and never the API key.
4. In-memory cache of incident context per id for 60 seconds, bypassed with `?fresh=1`. Keep it a small module (`apps/api/src/cache/`) with its own test.
5. If the data source can't be created at startup (no key and no `fixtures/`), `server.ts` prints its message and exits 1, with no stack trace.
6. Tests with `app.inject` and a fake `DataSource`: ordering, 404, 503 and 502 shapes, cache hit/bypass, response validates against the shared schema. One test runs against the mock data source and the real `fixtures/`.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/**`, `apps/api/src/cache/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock` then `curl -s localhost:3001/api/incidents | head` lists the `[JV-POC]` incidents; `curl -s localhost:3001/api/incidents/<id>/context` returns accounts and subscriptions.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add incident list and context routes`.
````

</details>

### Session 17: Idempotent note writer

- **Goal**: Reusable module that writes one note per account, skipping refs that already exist.
- **Files it may touch**: `apps/api/src/approval/**`
- **Prompt file**: [`prompts/17-note-writer.v1.md`](prompts/17-note-writer.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 17: Idempotent note writer

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Notes and idempotency"), `apps/api/src/datasource/types.ts` and `packages/core/src/notes/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

A module that writes one note per account without duplicates, reporting a status per account. The approval route (next session) and E1 (with a later `runRef`) both use it.

## Do

1. `apps/api/src/approval/write-notes.ts`: given a `DataSource`, a `runRef` and `{ accountId, html }[]`:
   - list the account's notes; if any note content contains `Ref: <runRef>`, status `already-existed`; else `createAccountNote` with the given HTML, status `created`;
   - concurrency 4;
   - a failure on one account doesn't stop the others: status `failed` with a short message (no stack, no key).
   - Return `{ accountId, status, message? }[]` in input order.
2. Tests with a fake `DataSource` that records calls: first call creates N notes; a second identical call creates 0 and reports `already-existed` for all; a different `runRef` creates new notes; one account failing → others still created and the failure is listed with a message free of stack and key; never more than 4 calls in flight.

## Files you may touch

`apps/api/src/approval/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add idempotent note writer`.
````

</details>

### Session 18: Approval endpoint

- **Goal**: `POST /api/incidents/:id/approve`: server recompute, totals check, notes, CSV.
- **Files it may touch**: `apps/api/src/routes/approve.ts`, `apps/api/src/approval/**`, `apps/api/src/app.ts`
- **Prompt file**: [`prompts/18-approval-api.v1.md`](prompts/18-approval-api.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 18: Approval endpoint

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Architecture in one paragraph", "Notes and idempotency", "CSV export"), `packages/shared/src/dto.ts`, `packages/core/src/` (notes, csv, credits), `apps/api/src/routes/incidents.ts` and `apps/api/src/approval/write-notes.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`POST /api/incidents/:id/approve` recomputes credits on the server, checks totals against the client's, writes one note per included account without duplicates, and returns the CSV.

## Do

1. `apps/api/src/routes/approve.ts`:
   - Parse body with the shared schema. Fetch a **fresh** context (bypass cache).
   - Refuse if the incident is not resolved (409 `INCIDENT_NOT_RESOLVED`).
   - `computeCredits(context, policy, now)`, drop `excludedAccountIds`, compare totals by currency with `expectedTotalsByCurrency`; mismatch → 409 `TOTALS_MISMATCH` with server totals, and no note written.
   - `runNumber = 1` for now; `runRef = runRef(incidentId, 1)`.
   - For each included account with a total > 0, build its note with `buildNoteHtml` and write them all with `write-notes.ts`.
   - Return `{ runRef, csv: buildCsv(...), csvFileName, notes }`, with `csvFileName` = `outage-credits-<incident readableId>-R<run>.csv`.
2. Register the route in `app.ts`. In the app error handler, errors Fastify raises with a 4xx `statusCode` (for example an invalid JSON body) keep that status instead of becoming 502.
3. Tests with `app.inject` and a fake `DataSource` that records calls:
   - first approval creates N notes; second identical approval creates 0 and reports `already-existed` for all;
   - one account failing → others still created, response lists the failure;
   - excluded accounts get no note and no CSV row;
   - totals mismatch → 409, no note written;
   - ongoing incident → 409;
   - CSV header matches SPEC exactly; file name format.
4. Manual live check is **not** part of this session (it writes to the sandbox). The human runs it.

## Files you may touch

`apps/api/src/routes/approve.ts`, `apps/api/src/approval/**`, `apps/api/src/app.ts` (register route), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- In mock mode: two identical `curl -X POST` approvals → second response has every note `already-existed`.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): add approval endpoint with csv export`.
````

</details>

### Session 19: Web: API client and incident list

- **Goal**: Typed web API client and the incident list with simple URL routing.
- **Files it may touch**: `apps/web/src/**`
- **Prompt file**: [`prompts/19-web-incidents.v1.md`](prompts/19-web-incidents.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 19: Web: API client and incident list

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 1), `packages/shared/src/dto.ts` and `apps/web/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

A user opens the app and sees the incidents, and can pick one.

## Do

1. `apps/web/src/api/client.ts`: typed fetchers for `GET /api/policy`, `GET /api/incidents` and `GET /api/incidents/:id/context` (with an optional `fresh` flag that adds `?fresh=1`), responses parsed with the shared Zod schemas. Typed errors for non-2xx responses.
2. `apps/web/src/features/incidents/IncidentList.tsx`: table of incidents (name, status badge, severity, start, end, duration, impacted accounts). Resolved first. Loading, empty and error states. Use TanStack Query.
3. Click → review view, with URL `?incident=<id>` (simple client-side routing; no router library). Until session 20 adds the review page, the view shows the incident name and a link back to the list. Replace the scaffold's health page; keep the live/mock indicator in the header.
4. Keep styling plain and readable: CSS modules, a neutral palette, tabular numbers. Accessible: a real `<table>`, rows reachable by keyboard.
5. Tests (`@testing-library/react`, fake fetch): list renders and orders; loading and empty states; error state renders on 502; clicking an incident sets `?incident=<id>` and shows its name.

## Files you may touch

`apps/web/src/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: open http://localhost:5173, the `[JV-POC]` incidents are listed, clicking one opens it.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add api client and incident list`.
````

</details>

### Session 20: Web: review state, header and totals

- **Goal**: Review state computed in the browser by `@oca/core`, page header and live totals.
- **Files it may touch**: `apps/web/src/features/review/**`, `apps/web/src/**` (routing, money format)
- **Prompt file**: [`prompts/20-web-review-state.v1.md`](prompts/20-web-review-state.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 20: Web: review state, header and totals

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 1–3, "Architecture in one paragraph"), `packages/shared/src/`, `packages/core/src/index.ts` and `apps/web/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Opening an incident shows its review page: credits computed in the browser by `@oca/core`, a header and live totals. The table comes next session.

## Do

0. `apps/web` doesn't depend on `@oca/core` yet: add `"@oca/core": "workspace:*"` to `apps/web/package.json`, update `pnpm-lock.yaml` with `pnpm install --offline` (a workspace link needs no network), and adjust `apps/web/tsconfig*.json` references if the build needs it.
1. `apps/web/src/features/review/useReviewState.ts`: holds `context`, `basePolicy` (the ISP policy from `GET /api/policy`), `policy` (starts as `basePolicy`), `setPolicy`, `excludedAccountIds`, `toggleExcluded`; derives `result = computeCredits(context, policy, now)` with `useMemo`, and `includedTotalsByCurrency`. `setPolicy` and `basePolicy` are unused in this session but exported: E3 depends on them.
2. `apps/web/src/features/review/ReviewPage.tsx`: header (incident name, window, duration, provisional banner if ongoing) and a sticky totals bar. Loading and error states. It replaces the placeholder view from session 19.
3. Money formatted with `Intl.NumberFormat` per currency, in one small helper.
4. Keep styling plain and readable: CSS modules, a neutral palette, tabular numbers.
5. Tests: the hook computes the result from a fake context and policy; `toggleExcluded` drops an account from `includedTotalsByCurrency` and adding it back restores it; the page shows the header, the provisional banner for an ongoing incident, and totals per currency; error state on 502.

## Files you may touch

`apps/web/src/features/review/**`, `apps/web/src/App.tsx` (routing to the review page), `apps/web/package.json` and `apps/web/tsconfig*.json` (the `@oca/core` dependency only), `pnpm-lock.yaml`, a shared money-format helper under `apps/web/src/`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: opening the `[JV-POC]` incident shows its header and totals.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add review state, header and totals`.
````

</details>

### Session 21: Web: credit review table

- **Goal**: Per-account review table with expandable lines, explanations and exclude toggles.
- **Files it may touch**: `apps/web/src/features/review/**`
- **Prompt file**: [`prompts/21-web-review-table.v1.md`](prompts/21-web-review-table.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 21: Web: credit review table

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 2–3, "Explanations"), `packages/core/src/index.ts` and `apps/web/src/features/review/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The user sees per-account credits with explanations, and can exclude accounts with totals updating immediately. No approval yet.

## Do

1. `apps/web/src/features/review/ReviewTable.tsx`: one row per account (name, readable id, credit, short explanation, exclude checkbox), expandable to its subscription lines with the full explanation from `explainLine`.
   - Zero-credit lines are shown greyed with their reason.
   - Excluded rows are visibly struck through and drop out of totals immediately.
   - Render `previouslyCreditedCents`/`deltaCents` columns only when any line has them (E1 fills them).
2. Render it in `ReviewPage.tsx` below the totals bar.
   - If `explainLine` throws for a line (malformed data), show "Explanation unavailable" for that line; the table never crashes.
3. Accessible: real `<table>`, labelled checkboxes, keyboard expand/collapse.
4. Tests (`@testing-library/react`, fake fetch): selecting an incident shows rows; toggling exclude updates totals; expanded row shows the explanation text from `core`; zero lines show their reason; delta columns appear only when a line has `deltaCents`; expand works from the keyboard.

## Files you may touch

`apps/web/src/features/review/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: open http://localhost:5173, pick the `[JV-POC]` incident, toggle an account, totals change.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add credit review table`.
````

</details>

### Session 22: Web: approve action and CSV download

- **Goal**: Approve button, confirmation dialog, POST and CSV download.
- **Files it may touch**: `apps/web/src/features/approval/**`, `ReviewPage.tsx`, `apps/web/src/api/client.ts`
- **Prompt file**: [`prompts/22-web-approve.v1.md`](prompts/22-web-approve.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 22: Web: approve action and CSV download

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 4, "CSV export"), `packages/shared/src/dto.ts`, `apps/web/src/features/review/` and `apps/api/src/routes/approve.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

From the review page, the user approves after a confirmation and gets the CSV.

## Do

1. `apps/web/src/api/client.ts`: `approve(incidentId, body)`; map 409 `TOTALS_MISMATCH` and `INCIDENT_NOT_RESOLVED` to typed errors.
2. `apps/web/src/features/approval/ApproveButton.tsx`: disabled when the incident isn't resolved or nothing is owed. Opens a confirmation dialog summarizing: accounts included, accounts excluded, totals, "this writes a note on N accounts in gaiia".
3. On confirm: POST `{ policy, excludedAccountIds, expectedTotalsByCurrency }`, then trigger the CSV download (`Blob` + object URL, `csvFileName` from the response). Keep the response in state for session 23's result view.
4. Wire it into `ReviewPage.tsx` with minimal changes (one import, one element).
5. Tests: button disabled for ongoing incidents and when nothing is owed; the dialog shows the right counts; confirm posts the expected body and triggers a download with the right file name.

## Files you may touch

`apps/web/src/features/approval/**`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/api/client.ts`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: approve the resolved `[JV-POC]` incident → CSV downloads.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add approve action with csv download`.
````

</details>

### Session 23: Web: approval results and stale data

- **Goal**: Per-account note status, re-download, retry, and the totals-mismatch reload. Core complete.
- **Files it may touch**: `apps/web/src/features/approval/**`
- **Prompt file**: [`prompts/23-web-approval-result.v1.md`](prompts/23-web-approval-result.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23: Web: approval results and stale data

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 4, "Notes and idempotency"), `packages/shared/src/dto.ts` and `apps/web/src/features/{review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

After approving, the user sees which notes were created, already existed or failed, and recovers from stale data. The core feature is complete after this session.

## Do

1. `apps/web/src/features/approval/ApprovalResult.tsx`: per-account note status list (created / already existed / failed + message), a "Download CSV again" button, and a "Retry failed notes" action that simply re-approves (idempotency makes it safe; say so in the UI).
2. On `TOTALS_MISMATCH`: show "the incident or account data changed since you loaded it", with a reload button that refetches context with `?fresh=1`.
3. Render both from `ApproveButton`'s state, inside the approval folder (no further `ReviewPage.tsx` change).
4. Small cleanups from session 22: in `apps/web/src/api/client.ts` drop the `get` alias and the `init ? fetch(url, init) : fetch(url)` branch, and import `TotalsByCurrency` instead of the inline `import(...)` type; in `ApproveButton.tsx` type `accounts` as `AccountCredit[]` from `@oca/shared`.
5. Tests: happy path shows statuses; second approval shows all "already existed"; retry re-posts the same body; mismatch shows the reload prompt and reload fetches with `fresh=1`.

## Files you may touch

`apps/web/src/features/approval/**`, `apps/web/src/api/client.ts` (the cleanups in step 4 only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: approve the `[JV-POC]` incident → CSV downloads and statuses show; approve again → every account "already existed".

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): show approval results and handle stale data`.
````

</details>

### Session 23a: UI foundation with Tailwind

- **Goal**: Tailwind v4, design tokens with light and dark mode, small UI building blocks, restyled app shell and incident list.
- **Files it may touch**: `apps/web` config, `index.html`, `src/index.css`, `src/App.tsx`, `src/ui/**`, `src/features/incidents/**`, `AGENTS.md` (Stack line)
- **Prompt file**: [`prompts/23a-ui-foundation.v1.md`](prompts/23a-ui-foundation.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23a: UI foundation with Tailwind

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/` (all of it) and `apps/web/vite.config.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The app gets a clean admin-dashboard look with light and dark mode, built on Tailwind CSS v4. This session sets up the foundation and restyles the app shell and the incident list. Session 23b restyles the review and approval screens with the same building blocks.

`tailwindcss` and `@tailwindcss/vite` are already in `apps/web/package.json` and installed. Don't add other packages.

## Do

1. Wire Tailwind: add the `@tailwindcss/vite` plugin in `vite.config.ts`; `index.css` starts with `@import "tailwindcss";`.
2. Design tokens in `index.css` with `@theme`: semantic colors (`bg`, `surface`, `surface-muted`, `border`, `text`, `text-muted`, `accent`, `success`, `warning`, `danger`, each with a readable foreground), radius, and a system font stack. Dark mode redefines the same tokens, so components never write `dark:` per color.
   - Dark mode follows the system by default. A toggle in the header switches between system, light and dark; the choice is kept in `localStorage` (wrapped in `try/catch`) and applied as a `data-theme` attribute on `<html>` before first paint (small inline script in `index.html`).
   - Use `@custom-variant dark` keyed on that attribute plus the system preference.
3. Small UI building blocks in `apps/web/src/ui/`, styled with Tailwind classes only: `Button` (primary, secondary, ghost; disabled state), `Badge` (neutral, success, warning, danger, info), `Card` (with optional title and actions), `Alert` (info, warning, danger; `role="alert"` for danger), `Spinner`/loading text, and table class helpers (header, row hover, numeric right-aligned cells with tabular numbers). Keep each tiny; no component library.
4. App shell: a top bar with the product name, the live/mock badge and the theme toggle; content in a centered max-width container with consistent page padding. Readable at 375 px wide (tables scroll horizontally inside their card, the page doesn't).
5. Restyle the incident list with the building blocks: table in a card, status as a colored badge (resolved = success, ongoing = warning, other = neutral), severity badge, muted secondary text, clear loading, empty and error states.
6. Remove the CSS modules this session replaces (`App.module.css`, `features/incidents/IncidentList.module.css`). Leave `features/review/*.module.css` for session 23b.
7. Update the Stack line in `AGENTS.md`: `apps/web` uses Tailwind CSS v4 with small building blocks in `apps/web/src/ui/`; no UI kit.
8. Tests: the theme toggle cycles system → light → dark and sets `data-theme`; the choice survives a remount; a broken `localStorage` doesn't crash the app. Existing tests keep passing; they query by role and text, not by class.

## Files you may touch

`apps/web/vite.config.ts`, `apps/web/index.html`, `apps/web/src/index.css`, `apps/web/src/App.tsx`, `apps/web/src/App.module.css` (delete), `apps/web/src/main.tsx`, `apps/web/src/ui/**`, `apps/web/src/features/incidents/**`, `AGENTS.md` (Stack line only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: the incident list looks like a clean admin dashboard in light and dark mode. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add tailwind foundation, dark mode and restyled incident list`.
````

</details>

### Session 23b: Restyle review and approval screens

- **Goal**: Review header, totals, table, approval dialog and results in the same look; no CSS modules left.
- **Files it may touch**: `apps/web/src/features/{review,approval}/**`, `apps/web/src/ui/**`
- **Prompt file**: [`prompts/23b-ui-review-approval.v1.md`](prompts/23b-ui-review-approval.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23b: Restyle review and approval screens

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/index.css`, `apps/web/src/ui/` and `apps/web/src/features/{review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The review and approval screens use the same clean admin-dashboard look as the incident list, in light and dark mode, with the building blocks from session 23a. Behaviour doesn't change.

Don't add packages. Use the tokens and `apps/web/src/ui/` building blocks; add a building block there only if two places need it.

## Do

1. Review header: a card with the incident name, a status badge, the window and duration as muted text, and a back link. The provisional banner becomes a warning `Alert`.
2. Totals bar: a sticky card at the top of the review with one large figure per currency, the included/excluded account counts, and the Approve button aligned right.
3. Review table: inside a card; numbers right-aligned with tabular figures; the expand control is a clear chevron button; expanded subscription lines are indented on a muted background; zero-credit lines muted with their reason; excluded rows struck through and dimmed; delta columns styled like the others.
4. Approval: the confirmation dialog is a centered panel with a dimmed backdrop, a clear summary list, a primary "Confirm approval" and a secondary "Cancel". The result view is a card with per-account status badges (created = success, already existed = neutral, failed = danger with the message), "Download CSV again" as a secondary button, and the retry note. The totals-mismatch prompt is a warning `Alert` with its reload button.
5. Loading and error states use the shared building blocks.
6. Fixes from the 23a screenshots, in the incident list and the review header alike: the incident table must fit at 1280 px without horizontal scrolling (it currently hides "Impacted accounts"); dates read like `Nov 3, 2026, 06:00 UTC`; durations over 48 h read like `3d 0h` (`694d 12h` for the old sandbox incident). Put the date and duration formatters in one small module under `apps/web/src/` and use it in both places.
7. Delete `features/review/*.module.css` and any other CSS module left; the app has no CSS modules after this session.
8. Readable at 375 px wide: tables scroll inside their card, the totals card wraps.
9. Tests keep passing (add one for the formatters); adjust a test only where the markup it queries changed, and say which in your summary.

## Files you may touch

`apps/web/src/features/review/**`, `apps/web/src/features/approval/**`, `apps/web/src/features/incidents/**`, `apps/web/src/ui/**`, a date/duration format module under `apps/web/src/`, `apps/web/src/index.css` (tokens only if one is missing), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: the review page, the approval dialog and the result view look consistent with the incident list in light and dark mode. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): restyle review and approval screens`.
````

</details>

### Session 23c: Review table that reads at a glance

- **Goal**: Stable columns on expand, plan badges, a visual formula per line from its steps, expand animations.
- **Files it may touch**: `apps/web/src/features/review/**`, `apps/web/src/ui/**`
- **Prompt file**: [`prompts/23c-review-table-ux.v1.md`](prompts/23c-review-table-ux.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23c: Review table that reads at a glance

Outage Credit Assistant POC. Read `AGENTS.md`, `packages/shared/src/credit.ts` (credit lines and their `steps`), `packages/core/src/credits/explain.ts`, `apps/web/src/ui/` and `apps/web/src/features/review/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The account table is easy to scan: no layout jumps, plan names stand out, and each line's credit is shown as a short visual formula instead of a sentence. Expanding feels smooth.

Don't add packages. Plain CSS transitions and Tailwind only.

## Do

1. **Stable layout.** Expanding a row must not shift columns left or right, and the Exclude column must stay visible on expanded rows. Give the table fixed column widths (`table-layout: fixed` with a `<colgroup>`), and make expanded subscription rows use the same columns (an empty or aligned cell under Exclude; no `colSpan` that drops it). Long text wraps inside its cell.
2. **Plan badges.** Product (plan) names render as a neutral `Badge` wherever they appear in the table, so a plan is visually distinct from explanation text.
3. **Visual explanation**, built from the line's structured `steps`, not by parsing the `explainLine` sentence:
   - Credited line: `[Plan badge] $57.99/mo × 3 of 30 days = $5.80`, with small muted chips for the parts that matter (for example "rounded up to whole days", "capped at 100%", "custom price"). Keep the full `explainLine` sentence available in the expanded row as secondary text or a `title`, so nothing is lost.
   - Not-credited line: `[Plan badge]` plus a reason badge in plain words (`Pending status`, `Discount product`, `Equipment`, `Unknown status`, `Unknown currency`, and so on: one label per `notCredited` reason, with a generic "Not credited" fallback for any reason the UI doesn't know).
   - Collapsed account row: a one-line summary such as `2 of 3 plans credited` with the plan badges, instead of "expand for details".
   - If a line's steps are missing or malformed, fall back to the existing "Explanation unavailable" text; never crash.
   - Put the step-to-visual mapping in one small module in `features/review/` with its own unit test.
4. **Animations**: expand/collapse animates height and opacity (CSS grid-rows or max-height transition, about 150–200 ms); the chevron rotates; rows have a subtle hover transition; excluding a row fades it. Everything respects `prefers-reduced-motion: reduce` (no motion).
5. Tests: expanded rows keep the Exclude column (same number of cells as the header); a credited line shows its formula; each known not-credited reason maps to its label and an unknown one falls back; the summary counts credited plans; malformed steps fall back. Existing tests keep passing.

## Files you may touch

`apps/web/src/features/review/**`, `apps/web/src/ui/**`, `apps/web/src/index.css` (motion utilities only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: on the Riverside incident, expanding a row doesn't shift columns, Exclude stays visible, and each line reads as a formula or a reason badge. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): make the review table visual and stable`.
````

</details>

### Session 23d: Clear approval wording, search and sort

- **Goal**: The dialog says what approving writes and why some accounts get nothing; search and sort on both tables.
- **Files it may touch**: `apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`
- **Prompt file**: [`prompts/23d-approval-copy-search-sort.v1.md`](prompts/23d-approval-copy-search-sort.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23d: Clear approval wording, search and sort

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Problem", "Notes and idempotency", "Out of scope"), `apps/web/src/ui/`, `apps/web/src/features/{incidents,review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The user knows exactly what approving does, and can find and order incidents and accounts.

Don't add packages.

## Do

1. **Approval dialog wording.** Replace the bare counts with what will happen, per group:
   - "**N accounts get a credit.** For each, a note is added to the account in gaiia with the amount and a reference, and a row is added to the CSV."
   - "**M included accounts are owed $0** (list each with its reason badge from the review table). Nothing is written for them." Show this group only when M > 0.
   - "**K accounts excluded** by you. Nothing is written for them." Only when K > 0.
   - A short muted line: "gaiia's API can't apply credits directly. Billing applies them from the CSV; the note tells support the credit is on its way."
   - The totals and the Confirm/Cancel buttons stay.
2. **Result view wording** matches: "Note added" / "Note already there (not duplicated)" / "Failed: …", and the CSV download is described as "the file billing uses to apply credits".
3. **Incident list**: a search box (incident name, case-insensitive), a status filter (All / Resolved / Ongoing), and sortable column headers (name, status, start, duration, impacted accounts). Default order stays the API's (resolved first, newest first). Sort state shows in the header (`aria-sort`) with a small arrow.
4. **Review table**: a search box (account name or readable id) and sortable headers for account name and credit. Searching or sorting never changes totals or exclusions; a "Showing X of Y accounts" hint appears while a search is active.
5. Keep the search/sort logic in small pure helpers (one per table, or one shared) with unit tests.
6. Small fixes from the 23c screenshot, in the review table: write "1 plan credited" / "All 2 plans credited" / "1 of 3 plans credited" instead of "1 of 1 plans credited"; in expanded lines, hide the long `explainLine` sentence behind a small "Details" toggle (collapsed by default) so the formula stands alone.
7. Animations consistent with session 23c: the dialog fades and scales in, the backdrop fades; respects `prefers-reduced-motion`.
8. Tests: the dialog shows the right three groups and counts for a context with credited, $0 and excluded accounts; search filters both tables; sort toggles ascending/descending and sets `aria-sort`; filtering the review table doesn't change totals.

## Files you may touch

`apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: on the Riverside incident the dialog says 9 accounts get a credit and 2 are owed $0 with their reasons; both tables search and sort. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): explain approval effects and add search and sort`.
````

</details>

### Session 23e: Reset approval notes for repeat testing

- **Goal**: `pnpm seed --reset-notes` deletes only the app's own approval notes on `[JV-POC]` incidents.
- **Files it may touch**: `scripts/seed*`, `apps/api/test/seed/**`, gaiia operations and generated types, `AGENTS.md` (one line)
- **Prompt file**: [`prompts/23e-seed-reset-notes.v1.md`](prompts/23e-seed-reset-notes.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23e: Reset approval notes for repeat testing

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Notes"), `SPEC.md` ("Notes and idempotency"), `packages/core/src/notes/`, `scripts/seed.ts`, `scripts/seed/` and `apps/api/test/seed/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

After approving in live mode, the tester can reset the sandbox so the next approval writes notes again. Today the dedupe check finds the old notes and every re-approval reports "already existed".

You have no network access. Write and test the code against a fake client; the coordinator or the human runs it live.

## Do

1. `pnpm seed --reset-notes`: for every `[JV-POC]` incident the seed manages (incident A and incident B, found the same way the seed finds them), list each impacted account's non-deleted, non-reply notes and delete (`deleteNote`) only the ones this app wrote: content contains both `[JV-POC] Outage credit approved` and `Ref: OC-`. Never delete any other note. Never touch incidents, accounts or subscriptions.
2. Print one line per deleted note (account readable id and the ref) and a final count. Errors from `deleteNote` (`NOT_NOTE_CREATOR`, `NOTE_ALREADY_DELETED`, `NOTE_NOT_FOUND`) are reported per note and don't stop the run; the exit code is 1 if any deletion failed.
3. `--reset-notes` runs alone: it doesn't seed, resolve or check notes. Combining it with `--resolve` or `--check-notes` is an error with a clear message.
4. Keep the selection logic (which notes to delete) a pure function with its own tests, like the other `*-plan.ts` modules.
5. Add the GraphQL operation if one is missing (and regenerate types with `pnpm codegen`, which works offline from `docs/schema.graphql`).
6. Tests with a fake client: only matching notes are selected (including a note with `[JV-POC]` but no `Ref: OC-`, and a non-JV-POC note, both kept); per-note errors are reported and the run continues; flag combinations are rejected.
7. Document the flag in the Commands table of `AGENTS.md` (one line).

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `apps/api/test/seed/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `AGENTS.md` (Commands table, one line), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Live check (coordinator or human, not this session): approve incident A in live mode, run `pnpm seed --reset-notes`, approve again → notes are `created`, not `already-existed`.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(seed): add a flag to reset approval notes`.
````

</details>

### Session 23f: Review header, totals and dialog polish

- **Goal**: UTC moves to column headers; page-title header with one meta line and bold duration; totals as a stats strip; dialog animates open and close.
- **Files it may touch**: `apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`, `apps/web/src/dateTime.ts`
- **Prompt file**: [`prompts/23f-review-header-polish.v1.md`](prompts/23f-review-header-polish.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23f: Review header, totals and dialog polish

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/ui/`, `apps/web/src/dateTime.ts` and `apps/web/src/features/{incidents,review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The top of the review page has a clear visual hierarchy, dates don't repeat "UTC" on every cell, and the approval dialog animates both when opening and when closing. Feedback from the human's review of the current UI.

Don't add packages.

## Do

1. **UTC in headers, not cells.** In the incident list, the column headers read `Start (UTC)` and `End (UTC)` and the cells drop the `UTC` suffix (`Nov 3, 2026, 06:00`). Add a formatter variant without the suffix in `dateTime.ts` rather than string-trimming.
2. **Review header.**
   - "← Back to incidents" moves out of the card and sits above it as a small muted link.
   - The header is a page title, not a boxed card: incident name (largest text on the page) with the status badge beside it.
   - One meta line under the title: `Nov 3, 2026, 06:00 → Nov 6, 2026, 06:00 UTC (**3d 0h**)`, with the duration in bold and "UTC" once at the end. Ongoing incidents read `… → now UTC (**5h 39m**, ongoing)`.
   - The provisional warning `Alert` stays, below the meta line.
3. **Totals card**, laid out as a stats strip:
   - left: a small muted label "Total credit" above the amount in large, bold, tabular figures; several currencies sit side by side, each with its code as the small label;
   - middle: two small stats separated by a vertical divider, "Included" and "Excluded", each a muted label over a number;
   - right: the Approve button, vertically centered.
   - Consistent padding with the other cards; it stays sticky and wraps cleanly at 375 px.
4. **Dialog animation on open and close.** Opening fades and scales the panel in and fades the backdrop; closing (Cancel, Escape, backdrop click if supported, or after a successful approval) plays the reverse before the dialog unmounts or `close()` is called. About 150 ms; no motion under `prefers-reduced-motion`. Keep focus handling and Escape behaviour as they are.
5. Tests: incident list headers say `Start (UTC)`/`End (UTC)` and cells have no `UTC`; the meta line shows the window with the bold duration; the totals strip shows label, amount and the two counts; the dialog closes on Cancel and on Escape (assert it ends up closed; don't assert timings). Existing tests keep passing; adjust only where the markup they query changed, and say which.

## Files you may touch

`apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`, `apps/web/src/dateTime.ts` and its test, `apps/web/src/index.css` (animation utilities only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: the review page top reads as title → meta line → totals strip; the dialog animates in and out. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): polish review header, totals and dialog motion`.
````

</details>

### Session 23g: Table toolbars and $0 accounts

- **Goal**: Styled search and segmented status filter, consistent sortable headers, accounts owed $0 set apart (no checkbox, own count), repeated plan badges collapsed.
- **Files it may touch**: `apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`
- **Prompt file**: [`prompts/23g-table-toolbar-zero-credit.v1.md`](prompts/23g-table-toolbar-zero-credit.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23g: Table toolbars and $0 accounts

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/ui/` and `apps/web/src/features/{incidents,review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Search, filters and sortable headers look like part of the design, and accounts owed $0 are visibly set apart so "11 included, 9 notes" never needs explaining. Feedback from the human's review of the current UI.

Don't add packages. Icons are inline SVG.

## Do

1. **Toolbar building blocks in `ui/`**, used by both tables:
   - `SearchInput`: a full-height input with a magnifier icon inside on the left, a placeholder (`Search incidents…`, `Search accounts…`), no visible label (`aria-label` instead), rounded border, focus ring in the accent color, and a clear (×) button when it has text. Same height as buttons.
   - `SegmentedControl`: a pill group for the incident status filter (`All 4` / `Resolved 2` / `Ongoing 2`, counts in muted text), replacing the native `<select>`. Keyboard: arrow keys move between options; it is a radio group for assistive tech.
   - The toolbar sits in the card header row, to the right of the card title on wide screens and under it on narrow ones. Remove the separate toolbar row.
2. **Consistent headers.** Sortable and non-sortable headers share one style (the same uppercase, size, letter spacing, color). Sortable headers show their arrow only on hover/focus or when active; the active column's arrow is in the accent color.
3. **$0 accounts set apart** in the review table:
   - A third count in the totals strip: Credited · No credit owed · Excluded (by you). "Included" goes away. Excluded means only what the user excluded.
   - Rows owed $0 render muted with a "No credit owed" badge and their reason badge(s), sorted after credited rows by default, and have no exclude checkbox (nothing would be written for them anyway); their expand still works.
   - The approval dialog's groups use the same three words.
4. **Repeated plan badges** collapse: `Mega 250 ×3` instead of three identical badges; different plans stay separate.
5. Tests: search clear button empties the search; the segmented control filters and is operable by arrow keys; sortable and plain headers render the same header class; $0 rows have no checkbox and show "No credit owed"; the totals strip shows the three counts; identical plans collapse into one badge with a count. Existing tests keep passing; adjust only where the markup they query changed, and say which.

## Files you may touch

`apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: both tables have a polished toolbar; on Riverside the strip reads 9 credited · 2 no credit owed · 0 excluded. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add table toolbars and set apart accounts owed nothing`.
````

</details>

### Session 23h: Quieter badges

- **Goal**: Squarer badges; credited plan badges neutral instead of green.
- **Files it may touch**: `apps/web/src/ui/**`, `apps/web/src/features/review/**`
- **Prompt file**: [`prompts/23h-quieter-badges.v1.md`](prompts/23h-quieter-badges.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23h: Quieter badges

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/ui/` and `apps/web/src/features/review/ReviewTable.tsx`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The review table asks for less attention. Feedback from the human: the green credited-plan badges are too loud, and pill-shaped badges should be square with slightly rounded corners.

Don't add packages.

## Do

1. All `Badge` variants use a small corner radius (about 4–6 px, e.g. `rounded-md`) instead of `rounded-full`. Keep padding and font size so they don't get bigger.
2. Plan badges in the review table drop the green tint. Credited plans: the neutral solid badge (light gray fill, normal text). Not-credited plans: no fill, muted text, faint dashed border. The distinction is fill vs outline, not color. Keep the accessible "…, not credited" label, the grouping (`Mega 250 ×2`) and credited-first order.
3. Status badges (resolved, ongoing, note results) keep their colors; only their shape changes.
4. Adjust tests only if they assert on the removed classes; say which.

## Files you may touch

`apps/web/src/ui/**`, `apps/web/src/features/review/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: badges are squarish; credited plan badges are neutral gray, not green. The coordinator checks this with a screenshot.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `style(web): quieter, squarer badges`.
````

</details>

### Session 24: E1 groundwork: credit deltas against prior runs

- **Goal**: Pure `applyPriorRuns` and `detectIncidentChanges` in `packages/core/src/runs`.
- **Files it may touch**: `packages/core/src/runs/**`, `packages/core/src/index.ts`
- **Prompt file**: [`prompts/24-run-deltas.v1.md`](prompts/24-run-deltas.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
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
````

</details>

### Session 25: E2 groundwork: draft customer notices

- **Goal**: Pure `draftNotices` in `packages/core/src/notices`.
- **Files it may touch**: `packages/core/src/notices/**`, `packages/core/src/index.ts`
- **Prompt file**: [`prompts/25-notice-drafts.v1.md`](prompts/25-notice-drafts.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 25: E2 groundwork: draft customer notices

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` section "E2 — Customer notices" and "Decisions" item 11, `packages/shared/src/` (`Notice`, `Account`, `CreditResult`) and `packages/core/src/`. E2's pure logic lands before the parallel group so its parallel session stays small. Nothing calls it yet.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Draft a per-account notice stating the credit and the outage it covers, choose the channel from communication preferences, skip opted-out customers. Nothing is sent.

## Do

1. `packages/core/src/notices/`: implement `draftNotices(context, result): Notice[]`:
   - one `Notice` per account with a credit > 0 (use `deltaCents` when present, so it stays right after E1);
   - channel: email if `communicationPreferences.email` and an email exists; else SMS if `communicationPreferences.sms` and a mobile number exists; else `skipped` with reason `opted-out` or `no-contact-point`;
   - if `result.policy.noticeRequiredContactSubscription` is set and the primary contact's `communicationTypeSubscriptions` doesn't include it → `skipped`, reason `opted-out`;
   - email: subject `Service credit for the <date> outage`, short plain-text body with the account name, outage window in plain words, amount, and "applied to your next invoice"; SMS: one message ≤ 160 characters with the same facts;
   - pure, deterministic, no clock.
2. Re-export it from `packages/core/src/index.ts`.
3. Tests: each channel branch, the contact-subscription setting on and off, SMS length limit with a long account name (truncate the name, never the amount), zero-credit accounts get nothing, delta used when present.

## Files you may touch

`packages/core/src/notices/**`, `packages/core/src/index.ts`, colocated tests. If a shared type is wrong, stop and explain instead of editing `packages/shared`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rE "Date\.now|new Date\(\)|process\.env|fetch\(" packages/core/src` returns nothing outside tests.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(core): draft customer credit notices`.
````

</details>

### Session 26: E1 groundwork: run store and run routes

- **Goal**: `RunStore` interface, null and SQLite stores, run routes in a Fastify plugin.
- **Files it may touch**: `apps/api/src/extensions/runs/**`
- **Prompt file**: [`prompts/26-run-store.v1.md`](prompts/26-run-store.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 26: E1 groundwork: run store and run routes

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` section "E1 — Credit runs and recalculation" (especially "Persistence"), `packages/shared/src/dto.ts` (`CreditRun`, `CreditRunSummary`) and `apps/api/src/app.ts`. E1's storage lands before the parallel group. It is not wired into the app yet (session 27 does that), and the app keeps using the null store until session 29a switches it on.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Credit runs can be stored in SQLite and read back over HTTP.

## Do

1. `apps/api/src/extensions/runs/store.ts`: `interface RunStore { listForIncident(incidentId): Promise<CreditRun[]>; nextRunNumber(incidentId): Promise<number>; save(run: CreditRun): Promise<void>; get(runId): Promise<CreditRun | undefined> }` and `createNullRunStore()` (empty list, always 1, save is a no-op).
2. `apps/api/src/extensions/runs/sqlite-store.ts`: `RunStore` on `node:sqlite` (`DatabaseSync`), file path passed in (tests use `:memory:`). Tables `credit_runs` and `credit_run_lines`; a run and its lines are written in one transaction. Schema created on startup with `CREATE TABLE IF NOT EXISTS`. Rows parsed with the shared Zod schemas on read.
3. `apps/api/src/extensions/runs/index.ts`: `registerRunsExtension(app, { runStore })` Fastify plugin with routes `GET /api/incidents/:id/runs` → `CreditRunSummary[]` and `GET /api/runs/:runId` → `CreditRun` (404 `RUN_NOT_FOUND` when missing). `createRunStore(env)` returns the null store.
4. Tests under that folder: SQLite round-trip, transaction rollback on a failing line insert, `nextRunNumber`, the null store, routes via `app.inject` on a bare Fastify instance with the SQLite store.

## Files you may touch

`apps/api/src/extensions/runs/**`, colocated tests. **No new dependencies.** Do not edit `packages/shared`; if a type is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(runs): add sqlite run store and run routes`.
````

</details>

### Session 27: Extension seams: API

- **Goal**: Wire the run store and `applyPriorRuns` into the context and approval routes. Behaviour unchanged.
- **Files it may touch**: `apps/api/src/{app,server}.ts`, `apps/api/src/routes/**`, `apps/api/src/approval/**`
- **Prompt file**: [`prompts/27-api-seams.v1.md`](prompts/27-api-seams.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
git diff --exit-code main...HEAD -- packages/shared
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 27: Extension seams: API

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` (sections E1, E2, E3), `PLAN.md` ("Parallel extensions" and its merge-point table), `packages/core/src/runs/`, `apps/api/src/extensions/runs/`, `apps/api/src/routes/` and `apps/api/src/approval/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Three extensions (E1 runs, E2 notices, E3 policy editor) will be built **in parallel, in separate worktrees**, from `main` after session 28. Add every API wiring point now, so E1 only fills files it owns and the branches merge without textual conflicts. Behaviour stays exactly the same.

## Do

1. `buildApp` takes `runStore` (default from `createRunStore(env)`, the null store) and registers `registerRunsExtension`.
2. The context route fills `priorRuns` from `runStore.listForIncident`, **after** the 60-second context cache (the cache keeps only the gaiia context), so a run saved a moment ago shows up on the next load. If reading runs fails, log it and return `priorRuns: []` rather than failing the page (see "Tolerate unexpected data" in `AGENTS.md`).
3. The approve route applies `applyPriorRuns(result, priorRuns)` before the totals check, takes the run number from `runStore.nextRunNumber` for the `runRef` and the CSV file name, and calls `runStore.save(run)` after notes are written. The saved run follows SPEC.md E1: incident snapshot, the exact policy used, lines, excluded account ids, totals.
4. Tests: approval still writes notes with `R1` refs via the null store; `priorRuns` is `[]`; with an in-memory fake `RunStore` holding one run, a second approval uses `R2`, credits only the delta, and `save` receives the run; the run routes answer through `buildApp`; existing tests still pass unchanged.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/**`, `apps/api/src/approval/**`, colocated tests. Do **not** change `packages/shared` types: if one is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` shows no change to `packages/shared/`.
- App behaviour in `pnpm dev:mock` is identical to before.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `refactor(api): wire run store into context and approval routes`.
````

</details>

### Session 23i: Core hardening: totals, CSV safety, warnings

- **Goal**: `sumTotals`, CSV injection escaping and BOM, `explainLine` never throws, missing end-date warning.
- **Files it may touch**: `packages/shared/src/credit.ts`, `packages/core/src/**`, approve route, web review/approval
- **Prompt file**: [`prompts/23i-core-hardening.v1.md`](prompts/23i-core-hardening.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23i: Core hardening: totals, CSV safety, warnings

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Tolerate unexpected data"), `SPEC.md` ("Credit policy", "CSV export"), `packages/shared/src/credit.ts`, `packages/core/src/`, `apps/api/src/routes/approve.ts`, `apps/web/src/features/{review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Decisions the human made after reviewing the first build: one shared way to add up totals, a CSV that is safe to open in Excel, explanations that never crash, and a visible warning when a subscription ended without an end date.

Don't add packages.

## Do

1. **`sumTotals`** in `packages/core`: sums account totals (or credit lines) by currency into `TotalsByCurrency` without `as` casts (iterate over typed entries or the shared currency list). Replace the hand-written sums in `apps/api/src/routes/approve.ts` and `apps/web/src/features/review/useReviewState.ts` with it. Behaviour unchanged.
2. **CSV formula injection.** In `buildCsv`, any text cell that starts with `=`, `+`, `-`, `@`, tab or carriage return gets a leading `'`. Numbers stay numbers (a negative amount is not text).
3. **UTF-8 BOM.** The downloaded CSV starts with a BOM so Excel on Windows reads `—` and `→`. Add it where the browser builds the `Blob` (approval download and "Download CSV again"), not inside `buildCsv`, so the API response and tests keep the plain text.
4. **`explainLine` never throws.** On malformed or missing steps it returns a generic sentence ("Credit details unavailable for <product>.") instead of throwing. Remove now-redundant try/catch wrappers around it in the web app.
5. **Missing end-date warning.** A cancelled subscription with no `unassignedAt`, or a suspended one with no `suspendedAt`, is still credited for the whole outage (unchanged), but the credit line carries a warning:
   - `packages/shared`: add a `warnings` list to the credit line schema (known value `missingEndDate`, default `[]`). Parsing tolerates unknown values: they are dropped, never fatal.
   - `packages/core`: set it in the computation.
   - Web: the expanded line shows a small warning badge "No end date — credited for the full outage"; the collapsed account summary shows a warning icon with the same text as `title`.
6. Remove the redundant `onKeyDown` on the review table's expand button (buttons already handle Enter and Space).
7. Tests: `sumTotals` with several currencies and empty input; each injection prefix escaped and negative numbers untouched; the BOM is the first character of the downloaded blob; `explainLine` with malformed steps returns the generic sentence; the warning appears for both statuses and not for normal lines; unknown warning values parse without failing.

## Files you may touch

`packages/shared/src/credit.ts`, `packages/core/src/**`, `apps/api/src/routes/approve.ts`, `apps/web/src/features/{review,approval}/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rn " as keyof TotalsByCurrency" apps packages` returns nothing.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `fix(core): harden totals, csv output, explanations and end-date warnings`.
````

</details>

### Session 23j: API hardening: tolerant data, clearer errors, policy edits

- **Goal**: No cast on gaiia responses, bad accounts dropped with a warning, cheaper incident list, safe error logs, edited policy recorded in notes and CSV.
- **Files it may touch**: `apps/api/src/**`, `packages/shared/src/dto.ts`, core notes/csv, review page alert
- **Prompt file**: [`prompts/23j-api-hardening.v1.md`](prompts/23j-api-hardening.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23j: API hardening: tolerant data, clearer errors, policy edits recorded

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Tolerate unexpected data" and "Secrets"), `SPEC.md` ("Notes and idempotency", "CSV export"), `docs/api-notes.md`, `packages/shared/src/dto.ts`, `apps/api/src/` and `packages/core/src/{notes,csv}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Decisions the human made after reviewing the first build: unexpected gaiia data never fails a whole page, errors say what happened without leaking secrets, and an approval with an edited policy is recorded as such.

Don't add packages. `pnpm codegen` works offline.

## Do

1. **No cast on gaiia responses.** `apps/api/src/gaiia/client.ts`: `request` returns `unknown` data (or takes a parser); each operation's result is parsed at the call site with a small Zod schema or the mapper, instead of `z.custom<TResult>()`. Keep the generated types for building queries.
2. **A deleted or unreadable impacted account doesn't fail the incident.** The live mapper (and the mock data source, which must behave the same) drops it and records a warning. Add `warnings: { code: string; message: string }[]` (default `[]`) to the shared incident context DTO. One bad incident in the incident list is skipped with a warning in mock mode too, as live already does.
3. The review page shows context warnings as one warning `Alert` under the header ("1 impacted account couldn't be read and was left out").
4. **Incident list cost.** Ask for `impactedAccounts { totalCount }` in the list operation instead of one extra query per incident; regenerate types.
5. **Errors.** The app error handler logs `error.name` and, for `GaiiaError`, its code (never the message or the key) before answering 502. Note failures in `write-notes.ts` map known gaiia codes to short messages ("Rate limited, retry later", "Account not found") and keep the generic message otherwise.
6. **Approve response** is parsed with the shared response schema before sending, like the other routes.
7. **Edited policy.** The approve route compares the posted policy with the server's loaded policy. If they differ, the note gets one extra line "Policy edited for this run." and the CSV `explanation` column of each row starts with "[edited policy] ". Add an optional flag to `buildNoteHtml`/`buildCsv` for this; default output is unchanged.
8. Tests: a context with one missing account returns the others plus a warning; mock and live agree on a bad incident; the list query reads `totalCount`; logs never contain the key (inject an error whose message contains it); note error messages per code; the approve response validates; edited policy changes the note and CSV, unedited doesn't.

## Files you may touch

`packages/shared/src/dto.ts`, `packages/core/src/{notes,csv}/**`, `apps/api/src/**` (including `gaiia/operations/**` and `gaiia/generated/**`), `apps/web/src/features/review/ReviewPage.tsx` (the warnings alert only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rn "z.custom" apps/api/src` returns nothing.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `fix(api): tolerate bad gaiia data, clarify errors, record policy edits`.
````

</details>

### Session 23k: Small dev-experience fixes

- **Goal**: Web builds alone, fast "API unreachable", ongoing incidents refresh, seeding facts in api-notes.
- **Files it may touch**: web config, `main.tsx`, incidents feature, `docs/api-notes.md`
- **Prompt file**: [`prompts/23k-dev-experience.v1.md`](prompts/23k-dev-experience.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23k: Small dev-experience fixes

Outage Credit Assistant POC. Read `AGENTS.md`, the root and `apps/web` `package.json` and `tsconfig*.json` files, `apps/web/src/main.tsx`, `apps/web/src/features/incidents/` and `docs/api-notes.md`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Leftovers from session 01 and from the seed sessions, each small.

Don't add packages.

## Do

1. **Web builds alone on a clean clone.** `pnpm --filter @oca/web build` must work without building `@oca/shared` and `@oca/core` first (for example: point the web build at their sources through the existing `development` export condition or TypeScript project references, whichever the repo already uses for the API). Prove it by deleting `packages/*/dist` and running the filtered build.
2. **"API unreachable" shows fast.** The TanStack Query client retries at most once, with a short delay, so the unreachable state appears in about a second instead of seven.
3. **Ongoing incidents refresh.** The incident list refetches every 60 seconds while any listed incident is ongoing, so durations tick.
4. **`docs/api-notes.md`** gains the seeding facts learned in sessions 11–14: US addresses need `county`; new accounts need the `Facilities Location` custom field; new accounts start with the billing cycle disabled, so their subscriptions can only be `PENDING`; and the `languagePreference` hand-patch in `docs/schema.graphql` (introspection hides it; a schema refresh loses it).
5. Tests: the query client's retry setting; the list sets a refetch interval only when an incident is ongoing.

## Files you may touch

`apps/web/package.json` (scripts only), `apps/web/tsconfig*.json`, `apps/web/vite.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/features/incidents/**`, `docs/api-notes.md`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `rm -rf packages/*/dist && pnpm --filter @oca/web build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `chore(web): build alone, fail fast and refresh ongoing incidents`.
````

</details>

### Session 23l: Seed more test incidents on existing accounts

- **Goal**: Three `[JV-POC]` incidents on existing accounts: 3h rounding, month boundary, ongoing.
- **Files it may touch**: `scripts/seed*`, `apps/api/test/seed/**`
- **Prompt file**: [`prompts/23l-seed-more-incidents.v1.md`](prompts/23l-seed-more-incidents.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23l: Seed more test incidents on existing accounts

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Test data", "Secrets" and "Tolerate unexpected data"), `SPEC.md` ("Credit policy" and "Worked examples"), `docs/api-notes.md` ("Seeding constraints"), `scripts/seed.ts`, `scripts/seed/` and `apps/api/test/seed/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The demo must not depend on seeded customers (new accounts can't hold active subscriptions). Incident A already uses existing sandbox accounts; add three more `[JV-POC]` incidents the same way, each showing a different credit rule, so the human can test more cases.

You have no network access. Write and test the code against a fake client, like the existing seed modules; the coordinator runs `pnpm seed` live afterwards and refreshes the fixtures.

## Do

1. Three incident seeds, built on the same plan/apply pattern and account selection as incident A (existing non-`[JV-POC]` accounts with active, creditable subscriptions; only adding them to the incident, never modifying them):
   - `[JV-POC] Short power blip — Eastgate`: resolved, 3 hours, so whole-day rounding shows (3h → 1 day).
   - `[JV-POC] Month-end outage — Northfield`: resolved, about 3 days crossing a month boundary (for example Oct 30 18:00 → Nov 2 06:00 UTC), with at least one account whose `billingPeriodDay` is set.
   - `[JV-POC] Ongoing node failure — Westbrook`: ongoing, started 2 days before the seed run (computed from the run time passed in, not a hard-coded date), so the provisional preview shows.
   - About 5 accounts each; overlap with incident A is fine.
2. Idempotent like the rest of the seed: re-running finds each incident by name, adds only missing accounts, and updates nothing else. The ongoing incident keeps its original start time on re-runs.
3. The fixture snapshot includes the three new incidents (same pinned `fetchedAt` rule as session 14).
4. Tests with a fake client: each plan, idempotent re-run, the ongoing start time stays fixed on a re-run, and account selection never picks a `[JV-POC]` account.

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `apps/api/test/seed/**`, `apps/api/src/gaiia/operations/**` and `generated/**` (only if an operation is missing), colocated tests. Not `fixtures/` (the coordinator refreshes it live).

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Live (coordinator, not this session): `pnpm seed` creates the three incidents; a second run reports no changes; `pnpm dev:mock` lists them.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(seed): add three incidents on existing accounts`.
````

</details>

### Session 23m: Parse gaiia responses instead of casting them

- **Goal**: Every gaiia response is checked by a small schema at its call site; no `z.custom` cast.
- **Files it may touch**: `apps/api/src/gaiia/**`, `apps/api/src/datasource/live.ts`, `scripts/seed/**`, `apps/api/test/seed/**`
- **Prompt file**: [`prompts/23m-gaiia-client-parse.v1.md`](prompts/23m-gaiia-client-parse.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 23m: Parse gaiia responses instead of casting them

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Validate at boundaries" and "Tolerate unexpected data"), `docs/api-notes.md`, `apps/api/src/gaiia/`, `apps/api/src/datasource/live.ts` and `scripts/seed/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`apps/api/src/gaiia/client.ts` ends with `return z.custom<TResult>().parse(data)`, which is a cast of external data to the generated type. Replace it so every gaiia response is checked by a schema at the call site. Behaviour stays the same for valid responses.

Don't add packages.

## Do

1. `request(document, variables, schema)`: the third argument is a Zod schema for the fields that caller actually reads; `request` returns `schema.parse(data)`'s output. A response that fails the schema raises a `GaiiaError` with code `INVALID_RESPONSE` (no response body or key in the message). The generated `TypedDocumentNode` still types the variables.
2. Update every caller: `apps/api/src/datasource/live.ts` (5 calls) and the seed modules `scripts/seed/{incident-a,customers,reset-notes,note-check}.ts` and any other caller `pnpm typecheck` finds. Keep each schema small: only the fields used, with `.passthrough()` or the default object behaviour so extra fields gaiia adds later don't break anything. Put schemas next to their caller, or in `apps/api/src/gaiia/schemas.ts` when the live data source and the seed share one.
3. Where the live data source then maps values, keep the existing "drop with a warning" behaviour for a malformed record: a schema failure on one account's subscriptions must not fail the whole incident (session 23j's rule). Use per-record `safeParse` there rather than failing the whole response.
4. Tests: a valid response parses unchanged; a response missing a used field raises `INVALID_RESPONSE`; an extra unknown field is accepted; the live data source still drops one malformed account with a warning. Update existing client tests for the new signature.

## Files you may touch

`apps/api/src/gaiia/**` (not `generated/`), `apps/api/src/datasource/live.ts`, `scripts/seed/**`, `scripts/seed.ts`, `apps/api/test/seed/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `grep -rn "z.custom" apps/api/src scripts` returns nothing (tests included).

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `fix(api): parse gaiia responses instead of casting them`.
````

</details>

### Session 28: Extension seams: web

- **Goal**: Three empty panels in `ReviewPage`, `applyPriorRuns` in review state, ownership in `AGENTS.md`.
- **Files it may touch**: `apps/web/src/features/{review,runs,notices,policy-editor}/**`, `AGENTS.md` (append)
- **Prompt file**: [`prompts/28-web-seams.v1.md`](prompts/28-web-seams.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
git diff --exit-code main...HEAD -- packages/shared
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 28: Extension seams: web

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` (sections E1, E2, E3), `PLAN.md` ("Parallel extensions" and its merge-point table), `packages/core/src/index.ts` and `apps/web/src/features/review/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The three extensions are built next **in parallel, in separate worktrees, from the commit after this one**. Add every web wiring point now, so each extension only fills folders it owns and `ReviewPage.tsx` never needs editing. Behaviour stays exactly the same.

## Do

1. `useReviewState` applies `applyPriorRuns(result, context.priorRuns)`.
2. `apps/web/src/features/runs/RunsPanel.tsx`: `({ context, result }) => null`. Rendered once in `ReviewPage`, above the table.
3. `apps/web/src/features/notices/NoticesPanel.tsx`: `({ context, result, excludedAccountIds }) => null`. Rendered once in `ReviewPage`, below the table.
4. `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx`: `({ policy, basePolicy, onChange }) => null`, wired to `useReviewState`'s `policy` / `basePolicy` / `setPolicy`. Rendered once in `ReviewPage`, next to the totals bar.
5. `ReviewPage.tsx` must end up with all three panels in place, so no extension edits it.
6. Tests: the three panels render nothing; a context with `priorRuns` shows the delta columns; existing tests still pass unchanged.
7. Append a short "Extension ownership" section to `AGENTS.md` that copies the ownership table from `PLAN.md`.

## Files you may touch

`apps/web/src/features/{runs,notices,policy-editor}/**`, `apps/web/src/features/review/**`, colocated tests, `AGENTS.md` (append only). Do **not** change `packages/shared` types: if one is missing, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` shows no change to `packages/shared/`.
- App behaviour in `pnpm dev:mock` is identical to before.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `refactor(web): add extension panels for runs, notices and policy editor`.
````

</details>

### Session 29a: E1: credit runs and recalculation

- **Goal**: E1: switch on SQLite runs, credit only deltas end to end, show change banner and past runs.
- **Files it may touch**: `packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**`
- **Prompt file**: [`prompts/29a-credit-runs.v1.md`](prompts/29a-credit-runs.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
{ git diff --name-only main...HEAD; git ls-files -o --exclude-standard; } | grep -vE '^(packages/core/src/runs|apps/api/src/extensions/runs|apps/web/src/features/runs)/' ; test $? -eq 1
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 29a: E1: credit runs and recalculation

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Extension ownership"), `SPEC.md` section "E1 — Credit runs and recalculation" and "Decisions" item 10, `packages/core/src/runs/`, `apps/api/src/extensions/runs/`, `apps/web/src/features/runs/`.

You run **in parallel** with sessions 29b (notices) and 29c (policy editor) in other worktrees, all from the same commit. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Every approval is saved as a credit run. When the incident changes after a run, the app shows what changed and credits only the difference still owed. Past runs are viewable.

Use the building blocks in `apps/web/src/ui/` (Card, Badge, Button, Alert, table helpers) and the existing tokens so the panel matches the rest of the app in light and dark mode. You can't open a browser; the coordinator checks the look with screenshots.

## Do

1. `createRunStore(env)` returns the SQLite store, file from `RUNS_DB_PATH` (default `data/credit-runs.sqlite`, create the folder).
2. Flow test under `apps/api/src/extensions/runs/`: `buildApp` with a fake data source and an SQLite `:memory:` store; approval → change the window in the fake data source → approval again produces `R2` notes with only the delta.
3. `apps/web/src/features/runs/`: `RunsPanel` shows a change banner (from `detectIncidentChanges(context.incident, latest run)`) with old → new values, and a collapsible list of past runs (number, date, total, policy summary). Clicking a run opens a read-only view of it (snapshot, policy, lines, totals). Add the fetchers it needs **inside this folder** (`runs-api.ts`), not in the shared client.
4. Tests for the panel: no runs → renders nothing; changed window → banner text; run list → opens a run.
5. Two leftovers from earlier sessions: the SQLite store skips a stored run it can't parse (log it, keep the others) instead of failing the whole list; and the "Already credited $X; this run adds $Y." text built in `apps/api/src/routes/approve.ts` moves to `@oca/core` (export the existing helper or add one) so notes, CSV and saved runs word it the same way.

## Files you may touch

`packages/core/src/runs/**`, `apps/api/src/extensions/runs/**`, `apps/web/src/features/runs/**`, `apps/api/src/routes/approve.ts` (only to call the moved delta-text helper from item 5), and tests under those folders. **No new dependencies.** Do not edit `packages/shared`, `ReviewPage.tsx`, `ReviewTable.tsx` or `app.ts`; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` touches only the folders above.
- `pnpm dev:mock`: approve, edit `fixtures/context-<id>.json` locally to push `resolvedAt` one day later (revert after), reload with `?fresh=1` → banner + delta column; approve → `R2` notes. Report what you saw.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(runs): persist credit runs and show run history`.
````

</details>

### Session 29b: E2: customer notices panel

- **Goal**: E2: preview drafted notices per account by channel. Nothing is sent.
- **Files it may touch**: `packages/core/src/notices/**`, `apps/web/src/features/notices/**`
- **Prompt file**: [`prompts/29b-customer-notices.v1.md`](prompts/29b-customer-notices.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
{ git diff --name-only main...HEAD; git ls-files -o --exclude-standard; } | grep -vE '^(packages/core/src/notices|apps/web/src/features/notices)/' ; test $? -eq 1
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 29b: E2: customer notices panel

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Extension ownership"), `SPEC.md` section "E2 — Customer notices" and "Decisions" item 11, `packages/core/src/notices/`, `apps/web/src/features/notices/`.

You run **in parallel** with sessions 29a (runs) and 29c (policy editor) in other worktrees, all from the same commit. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Show the drafted notices on the review page: who gets an email, who gets an SMS, who is skipped, and what each message says. Preview only; nothing is sent.

Use the building blocks in `apps/web/src/ui/` (Card, Badge, Button, Alert, table helpers) and the existing tokens so the panel matches the rest of the app in light and dark mode. You can't open a browser; the coordinator checks the look with screenshots.

## Do

1. `apps/web/src/features/notices/NoticesPanel.tsx` (+ small components in the same folder): section "Customer notices (preview — nothing is sent)", built from `draftNotices(context, result)`.
   - Counts by channel.
   - A list with a channel badge (Email / SMS / Skipped + reason) per account.
   - Click to preview the full message.
   - Excluded accounts are not listed.
2. Rewrite the notice text in `draftNotices`: today it is one long sentence ("Hello <name>: $X USD credit for outage …"). Email: a greeting line, two or three short sentences (what happened, the credit amount, where it appears), and a sign-off; the subject date comes from a date formatter, not from splitting a formatted string. SMS stays one message ≤ 160 characters. Otherwise fix `draftNotices` only if the panel exposes a bug in it.
3. Tests: counts by channel, preview content, exclusion.

## Files you may touch

`packages/core/src/notices/**`, `apps/web/src/features/notices/**`, and tests under those folders. **No new dependencies.** Do not edit `packages/shared`, `ReviewPage.tsx`, or any API file; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` touches only the folders above.
- `pnpm dev:mock`: the `[JV-POC]` incident shows email, SMS and skipped notices.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(notices): preview customer credit notices by channel`.
````

</details>

### Session 29c: E3: policy editor with live preview

- **Goal**: E3: edit policy values with instant recompute of credits and totals.
- **Files it may touch**: `apps/web/src/features/policy-editor/**`
- **Prompt file**: [`prompts/29c-policy-editor.v1.md`](prompts/29c-policy-editor.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
{ git diff --name-only main...HEAD; git ls-files -o --exclude-standard; } | grep -vE '^apps/web/src/features/policy-editor/' ; test $? -eq 1
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 29c: E3: policy editor with live preview

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Extension ownership"), `SPEC.md` sections "Policy values", "Where the policy lives" and "E3 — Policy editor with live preview", `packages/shared/src/policy.ts`, `apps/web/src/features/policy-editor/`, `apps/web/src/features/review/useReviewState.ts`.

You run **in parallel** with sessions 29a (runs) and 29b (notices) in other worktrees, all from the same commit. Touch only the files listed below, or the merge will conflict.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Edit every policy value in the UI and see per-account credits and totals update immediately, before approving.

Use the building blocks in `apps/web/src/ui/` (Card, Badge, Button, Alert, table helpers) and the existing tokens so the panel matches the rest of the app in light and dark mode. You can't open a browser; the coordinator checks the look with screenshots.

## Do

1. `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx` (+ small components in the same folder): a collapsible "Credit policy" panel with
   - number input for `minimumOutageHours` (0–72, step 0.5), labelled as applying to each subscription's affected time;
   - toggles for `roundUpToWholeDays` and `capAtOneBillingPeriod`;
   - checkbox groups for creditable payment strategies, product types and category types (values from the shared enums);
   - select for the no-billing-period fallback;
   - text input for `noticeRequiredContactSubscription` (empty = none);
   - "Reset to ISP policy" and a "modified" badge when it differs from `basePolicy`.
2. Validate with the shared `CreditPolicy` Zod schema. Invalid input shows an inline error and does **not** call `onChange`; valid changes call `onChange` on every edit (the review recomputes in the browser, no debounce needed at this size). Edits are not saved back to `config/credit-policy.json`.
3. Tests: changing the minimum to 100h makes the review totals drop to 0 (render the panel together with the real `useReviewState` and `ReviewTable` in the test); unchecking `INTERNET_PLAN` zeroes internet lines; invalid value shows an error and keeps the last valid policy; reset restores `basePolicy` (use a base policy different from `DEFAULT_POLICY` in that test).

## Files you may touch

`apps/web/src/features/policy-editor/**` and tests under it. **No new dependencies.** Do not edit `packages/shared`, `useReviewState.ts`, `ReviewPage.tsx` or any API file; if you need to, stop and explain.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git diff --stat main...HEAD` touches only `apps/web/src/features/policy-editor/`.
- `pnpm dev:mock`: changing the minimum outage hours updates totals instantly; approval sends the edited policy (check the request body in the network tab or a test).

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add policy editor with live credit preview`.
````

</details>

### Session 30: Resolve a conflicting extension

- **Goal**: Only if an extension merge conflicted: merge that branch, resolve conflicts, one merge commit.
- **Files it may touch**: conflicted files only
- **Prompt file**: [`prompts/30-merge-extensions.v1.md`](prompts/30-merge-extensions.v1.md)
- **Acceptance**:

```sh
! git grep -nE '^(<<<<<<<|=======|>>>>>>>)'
git log -1 --format=%P | wc -w   # 2: a merge commit
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 30: Resolve a conflicting extension

Outage Credit Assistant POC. Read `AGENTS.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Sessions 29a (E1 runs), 29b (E2 notices) and 29c (E3 policy editor) were built in parallel from the same commit. The orchestrator cherry-picks each accepted extension onto `main`; when a cherry-pick conflicts, it aborts it and starts this session from the current `main`. Your one commit is that extension's commit replayed on `main` with its conflicts resolved, so `main` stays linear (no merge commits). This session is the only one allowed to run `git cherry-pick`, and only as described here.

## Do

1. Find the branch: `git branch --list 'session/29*' --no-merged HEAD`. Take the first by name. If there is none, stop without committing and say so. Its commit is `git log -1 --format=%H <branch>`.
2. `git cherry-pick --no-commit <commit>`.
3. List conflicted files. For each, read both sides and the base (`git show :1:<path>`, `:2:`, `:3:`) and keep **both** extensions' behaviour. Never drop one side to make it compile.
4. Expected conflict spots are listed in PLAN.md's merge-point table. Anything outside that table: explain why it happened in your summary.
5. Run the review loop on your resolutions only (the conflicted files), not on the extension code the human already accepted.
6. `git add` the resolved files and the rest of the cherry-picked changes, then `git commit -C <commit>` so the commit keeps the extension's own message. If another `session/29*` branch is still unapplied, say so: the orchestrator runs this session again for it.

## Files you may touch

The extension's files and the conflicted files. Nothing else without explaining why.

## Acceptance

- No conflict markers: `git grep -nE '^(<<<<<<<|=======|>>>>>>>)'` returns nothing.
- `HEAD` has exactly one parent and the extension's commit message.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (which branch, each conflict and how you resolved it).
````

</details>

### Session 31: Cross-extension integration pass

- **Goal**: Integration tests across E1/E2/E3, small integration fixes, dead seams removed.
- **Files it may touch**: `apps/*/test/integration/**`, extension folders, `ReviewPage.tsx`, `useReviewState.ts`
- **Prompt file**: [`prompts/31-integration.v1.md`](prompts/31-integration.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 31: Cross-extension integration pass

Outage Credit Assistant POC. Read `AGENTS.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3. All three extensions are merged into `main`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Prove the three extensions work together, fix what doesn't, and remove seams nothing uses any more.

## Do

1. The three features work together: an edited policy (E3) flows into notices (E2) and into the saved run (E1); notices use `deltaCents` after a recalculation (E1 + E2); the approve request carries the edited policy and the run stores it.
2. Add one integration test per pair above (web tests with a fake API, or API tests via `app.inject`) in `apps/web/test/integration/` and `apps/api/test/integration/`.
3. Fix integration bugs in the smallest place possible. List every non-test file you change and why.
4. Re-read the code for dead seams: wiring from sessions 27–28 that's now unused must be gone.

## Found by the coordinator after 29a–c (include these)

- When prior runs already cover an account, its row reads "No plans credited · No credit owed", and the totals strip counts it under "No credit owed". It should read "Already credited" (with the amount) and be counted separately, so "nothing left to pay" isn't confused with "never owed".
- The policy editor shows raw enum values (`ONE_TIME`, `INTERNET_PLAN`, `PENDING`). Show plain labels ("One-time", "Internet plan", "Pending"); keep the values in the data.
- With a failed note the CSV can't be downloaded (29a). The result view must say why ("Retry the failed notes to get the CSV") instead of hiding the button silently.

## Files you may touch

`apps/web/test/integration/**`, `apps/api/test/integration/**`; for integration fixes, any file under the three extensions' folders plus `apps/web/src/features/review/**` and `apps/web/src/features/approval/**`. Nothing else without explaining why.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: edit policy → totals and notices change → approve → run 1 listed → change fixture window → banner + deltas → approve → run 2 notes only for the delta.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `test: add cross-extension integration tests`.
````

</details>

### Session 32: README and prompting journal

- **Goal**: README (setup, mock mode, scope & priorities, cuts, next steps) and final prompting journal.
- **Files it may touch**: `README.md`, `prompts/README.md`, `docs/screenshot.png`
- **Prompt file**: [`prompts/32-docs.v1.md`](prompts/32-docs.v1.md)
- **Acceptance**:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

<details><summary>Full prompt (v1)</summary>

````markdown
# Session 32: README and prompting journal

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md`, `PLAN.md`, `prompts/README.md`, every file in `prompts/`, and `git log --oneline`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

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
   - How it was built: one paragraph on the one-prompt, one-session, one-commit workflow, link to `prompts/README.md`.
   - Commands table (copy from AGENTS.md).
2. `prompts/README.md`: fill the summary table (session, versions tried, one-shot yes/no, lesson) from the journal entries. Keep every entry; only add the table and fix inconsistencies. Write a closing "Lessons" section of 3–6 bullets drawn from the entries, not generic advice.
3. Check every command in the README actually works (`pnpm dev:mock` starts, `pnpm test` passes). Report anything that doesn't.

## Files you may touch

`README.md`, `prompts/README.md`, `docs/screenshot.png` (only if you can produce one; otherwise leave the placeholder).

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Every relative link in `README.md` resolves to an existing file.
- `prompts/README.md` has one table row per session that was run.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `docs: add readme and finalize prompting journal`.
````

</details>
