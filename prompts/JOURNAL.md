# Prompting journey

This project is built by coding agents: one prompt, one fresh session, one commit. The session's agent makes that commit on its own branch. The human reviews it, and on "accept" the orchestrator merges it into `main` and pushes. Agents never push or merge. This file records every prompt version, what happened, and what changed between attempts.

## Prompt file convention

- Every session prompt is a file: `prompts/NN-slug.vK.md` (`NN` = session number from `PLAN.md`, `K` = version, starting at 1). Parallel sessions use a letter suffix: `29a-`, `29b-`, `29c-`.
- **A prompt that was run is never edited in place.** If its result is rejected, the next attempt is a new file `NN-slug.v(K+1).md`; the old file stays as the record.
- The latest version of a session is the highest `K`. `PLAN.md` embeds v1 of each prompt; later versions live only here in `prompts/`.
- Exception: session 00's prompt was given as `00-discovery-and-plan.md` with no suffix. It counts as v1. A rerun would be `00-discovery-and-plan.v2.md`.
- Each session (accepted or rejected) gets a journal entry below, appended in run order, using the template at the end of this file.

## Summary

Filled in by session 32.

| Session | Versions tried | One-shot? | Lesson |
|---|---|---|---|
| 00 discovery and plan | v1 | yes | Read-only API discovery before writing the spec turned up three policy conflicts that would otherwise have been guessed. |

## Journal

### 00 — Discovery, spec and plan

- **Prompt file**: `00-discovery-and-plan.md` (v1)
- **Date**: 2026-12-10
- **Branch**: jv/discovery-plan
- **Outcome**: accepted (2026-12-11)
- **One-shot**: yes (no rejection; follow-ups applied the human's answers to the open questions)
- **Commit**: `chore: discovery, spec and plan` (amended to include the follow-ups)
- **What it produced**: `docs/schema.graphql` (introspected SDL), `docs/api-notes.md`, `SPEC.md`, `CLAUDE.md`, `PLAN.md`, prompts `01`–`13` (v1), this file, `ORCHESTRATOR.md`, discovery queries in `scripts/explore/`.
- **What surprised me**:
  - **There is no billing interval anywhere.** No monthly/yearly field on product, version or subscription. The cycle is per account (`billingSettings.billingPeriodDay`), always one calendar month, confirmed from invoice `fromDate`/`toDate`. And 47 of 61 sandbox accounts have no billing period at all. That became open question OQ-1.
  - **"Equipment" has no flag.** The Router rental is a recurring `DEBIT` like an internet plan; only its category type (`OTHER`) tells it apart. Discounts are separate subscriptions with positive prices. Both conflict with the draft policy and went to Open questions instead of being decided.
  - **The docs site is a client-rendered SPA.** A web fetch sees an empty shell. The rate-limit, pagination and error pages were recovered from the docs JS bundle.
  - **Pagination errors return HTTP 500** (`EXCESSIVE_PAGINATION`), and query cost follows the requested `first`, not the rows returned.
  - Nested page caps differ per field: 250 for impacted accounts and notes, 100 for account subscriptions, 10 for account invoices.
  - `createNote` has no `errors` field and notes have no external id, so idempotency has to come from a ref string inside the note content.
  - `UpdateIncidentInput.startedAt` is required even when only `resolvedAt` changes.
- **Follow-up (2026-12-11)**: the human answered the 13 open questions. SPEC.md gained a "Decisions" section. Prompts 02, 03, 05, 06, 08, 10 and 11a–c were updated in place, which is allowed because none had run yet. Main changes:
  - the policy is per ISP (`config/credit-policy.json`, `GET /api/policy`);
  - the 4h minimum applies to each subscription's affected time;
  - cents round up;
  - the notice channel rule is a setting;
  - the seed now also creates `[JV-POC]` customers and subscriptions (incident B). The schema shows two limits: `activatedAt` can't be backdated, and active subscriptions may need a billing cycle the API can't enable. Session 05 probes the second one;
  - the test-data prefix was renamed from `[JD-POC]` to `[JV-POC]`, including in this session's own brief.
- **Notes**: no sandbox data was created. `.env` in this worktree is a symlink to the main checkout's `.env` (git-ignored).

## Replan (2026-12-11)

- Session 01's first result was one large diff, mostly `pnpm-lock.yaml`, but still too big to review comfortably.
- The plan was re-split so every session yields one commit of about ≤ 300 hand-written lines (lockfiles, generated code and fixture JSON don't count). None of the replaced prompts had run. Old → new:

  | Old | New |
  |---|---|
  | 02 shared types | 02 domain + policy, 03 contracts + core stubs |
  | 03 credit engine | 04 rules, 05 compute, 06 explanations, 07 note + CSV builders |
  | 04 gaiia client | 08 client, 09 mappers + live data source, 10 mock data source |
  | 05 seed + fixtures | 11 incident A, 12 customers, 13 incident B + `--resolve`, 14 fixtures + note check |
  | 06 read API | 15 app factory + policy, 16 incident routes |
  | 07 approval API | 17 note writer, 18 approval endpoint |
  | 08 web review | 19 incident list, 20 review state, 21 review table |
  | 09 web approval | 22 approve + download, 23 approval results |
  | 10 extension seams | 27 API seams, 28 web seams |
  | 11a E1 runs | 24 run deltas, 26 run store + routes, 29a runs UI + SQLite switch-on |
  | 11b E2 notices | 25 notice drafts, 29b notices panel |
  | 11c E3 policy editor | 29c policy editor |
  | 12 merge extensions | 30 merge (only on conflict), 31 integration pass |
  | 13 docs | 32 docs |

- E1 and E2 were too big for one parallel session each, so their pure logic and storage (24–26) moved before the seams. E1, E2 and E3 still run as three parallel sessions from one commit.
- Self-review (`/simplify` + `/code-review high --fix`, repeated until clean) became part of the definition of done.
- Agents now make their one commit. The orchestrator merges and pushes after the human's accept.

### 01 — Monorepo scaffold

- **Prompt file**: `01-scaffold.v1.md`
- **Date**: 2026-12-11
- **Branch / worktree**: session/01-scaffold-v1
- **Outcome**: accepted
- **One-shot**: yes. Two follow-up prompts in the same session, after the process changed mid-run: one ran the self-review pass, one asked for a single commit made by the agent.
- **Diff stats**: 42 files changed, +5677 / −0 (5128 lines are `pnpm-lock.yaml`; ~550 hand-written)
- **Commit**: 3ad39c7 chore: scaffold pnpm monorepo with web, api, core and shared
- **What it produced**: pnpm workspace with `apps/api` (Fastify, `/api/health`, codegen wiring and the `Ping` operation), `apps/web` (Vite + React + TanStack Query health page), and `@oca/shared` / `@oca/core` loaded from source in dev via a `development` export condition.
- **What surprised me / lesson**:
  - The first result was correct but arrived as one large diff, mostly lockfile. That triggered the replan above.
  - Codegen dropped the `typescript` plugin: with it the generated file was 13.6k lines; `typescript-operations` alone gives 11. `CLAUDE.md`'s Stack section still lists the plugin.
  - The review pass made an unknown `DATA_SOURCE` value throw instead of silently hitting the live sandbox.
  - Left open: `@types/node` `^26` vs `engines` `>=22.13`; `@oca/web` can't build alone on a clean clone; TanStack Query's default retries delay the "API unreachable" state by ~7s.

### 02 — Shared domain and policy schemas

- **Prompt file**: `02-shared-domain-policy.v1.md`
- **Date**: 2026-12-12
- **Branch / worktree**: session/02-shared-domain-policy-v1
- **Outcome**: accepted
- **One-shot**: no. One follow-up prompt in the same session after the human's review: unknown gaiia enum strings must fall back (`'UNKNOWN'`, or `'OTHER'` for product category) instead of failing the parse. Cheaper than a full v2 rerun for a contained change.
- **Diff stats**: 5 files changed, +539 / −0 (~185 code, ~352 tests)
- **Commit**: c9c911c feat(shared): add domain and policy schemas
- **What it produced**: Zod schemas and types for `Incident`, `Account`, `Subscription`, `IncidentContext`; `CreditPolicy`, a frozen `DEFAULT_POLICY`, `CreditPolicyOverride` and `mergePolicy`.
- **What surprised me / lesson**:
  - v1 rejected unknown enum values, so any new gaiia value would have broken the incident parse. The prompt didn't say how to treat API drift. Later prompts that touch external data should say it.
  - The commit went over the line budget mostly through tests, which led to excluding test files from the budget (fca57f2).
  - Empty `creditable*` lists stay allowed (human's decision).
  - Left open for the engine (04–05) and mapper (09) sessions:
    - every unknown currency becomes `'UNKNOWN'`, so two different unknown currencies would share one total; keep the raw value or refuse to sum them;
    - the default `excludedStatuses: ['PENDING']` doesn't exclude `'UNKNOWN'`, so a subscription with an unrecognised status is credited;
    - cross-field checks (orphan subscriptions, `resolvedAt` before `startedAt`) are the mapper's job.

### 03 — Credit result, API contracts and core contract

- **Prompt file**: `03-shared-contracts.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/03-shared-contracts-v1
- **Outcome**: accepted
- **One-shot**: no. One follow-up prompt in the same session after the human's review: `AccountCredit` gets `totalsByCurrency` (an account can have lines in several currencies), and `primaryContact.email` becomes nullable so a missing email doesn't fail the incident parse.
- **Diff stats**: 11 files changed, +776 / −15 (~290 code, the rest tests and lockfile)
- **Commit**: feat(shared): add credit result and api contract types
- **What it produced**: `credit.ts` (explanation steps, `CreditLine`, `AccountCredit`, `CreditResult`), `dto.ts` (every API contract, E1/E2 types, API error schemas), and `@oca/core`'s function contract as stubs.
- **Process changes folded into this commit**:
  - prompts 03, 04, 05 and 09 (and their `PLAN.md` copies) now say how to handle gaiia enum values that fell back to `'UNKNOWN'`: never credited automatically, never in a currency total, and the mapper does cross-field checks;
  - `ORCHESTRATOR.md`: `main` stays linear. Accept fast-forwards, then folds the journal and pending process edits into the session's commit. No merge commits, no separate docs commits.
- **What surprised me / lesson**:
  - The self-review read the later prompts and caught that `priorRuns` must hold full runs, not summaries, for session 28's delta logic. Reading downstream prompts is worth asking for in contract sessions.
  - The prompt didn't allow `pnpm-lock.yaml`, but linking `@oca/core` to `@oca/shared` needed it. Allowed files should include the lockfile whenever a session may add a dependency.
  - Left for later: totals vs. line sums are checked in session 05's tests, not the schema; `CreditLine` has refines, so a Zod 4 `.extend()` on it fails; SMS bodies are capped at 160 characters.

### 04 — Credit rules: window, period, price, eligibility

- **Prompt file**: `04-credit-rules.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/04-credit-rules-v1
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 13 files changed, +753 / −3 (~195 code, the rest tests and lockfile)
- **Commit**: feat(core): add credit window, period, price and eligibility rules
- **What it produced**: pure `window`, `period`, `price` and `eligibility` modules in `packages/core/src/credits/`, a small `time.ts`, and a core vitest config with a 95% line threshold on `src/credits` (100% reached).
- **What surprised me / lesson**:
  - `pnpm --filter @oca/core test -- --coverage` drops the flag after the literal `--`, so the acceptance command in the prompt measured nothing. The session turned coverage on in the config instead. Prompts should give commands that were run once, not guessed.
  - Spec gaps it resolved itself (logged for the human): cancelled/suspended subscriptions with no end date are treated as in service; `fixed30Days` starts at UTC midnight of the outage start; billing periods use UTC days; `billingCycleEnabled` is ignored.

### 05 — Credit computation

- **Prompt file**: `05-credit-compute.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/05-credit-compute-v1 (parallel with 08)
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 3 files changed, +731 / −7 (~225 code, the rest tests)
- **Commit**: feat(core): implement credit computation
- **What it produced**: `computeCredits` in `packages/core/src/credits/compute.ts`, with every SPEC worked example as a named test; integer (BigInt) cents math; 100% line and branch coverage of `src/credits`.
- **What surprised me / lesson**:
  - The self-review caught a credited 0-cent line for a zero-length window. Zero affected hours is now `notInService`.
  - Interpretations logged for the human: a subscription whose account is missing throws; account totals list a currency even at 0; eligibility-rejected lines carry only `price` and `notCredited` steps; `roundUpToWholeDays: false` prorates on exact milliseconds.

### 08 — gaiia GraphQL client

- **Prompt file**: `08-gaiia-client.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/08-gaiia-client-v1 (parallel with 05–07; cherry-picked onto 05)
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 13 files changed, +959 / −15 (~312 hand-written, ~145 of it `.graphql`; generated code, tests and lockfile not counted)
- **Commit**: feat(api): add gaiia graphql client with pagination and rate limits
- **What it produced**: the five gaiia operations with codegen, `createGaiiaClient` (API key header, one retry on `RATE_LIMITED` capped at 30s, typed `GaiiaError`, key redacted from every error, 30s timeout) and a `paginate` helper with per-field page-size limits.
- **What surprised me / lesson**:
  - The review flagged the same `z.custom<TResult>()` (an unchecked cast) in all three rounds; the session kept it and left the call to the human. A prompt that says "no casts on external data" should also say where validation happens.
  - The `retryAt` format is undocumented; the client guesses ISO, epoch seconds or milliseconds.

### 06 — Plain-language credit explanations

- **Prompt file**: `06-credit-explanations.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/06-credit-explanations-v1 (parallel with 08–09; cherry-picked)
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 5 files changed, +511 / −0 (~205 code, the rest tests)
- **Commit**: feat(core): add plain-language credit explanations
- **What it produced**: `explainLine` (one sentence per line, matching SPEC's example exactly) and `format.ts` (UTC dates, money by currency, hours/days), both exported for the CSV and notes builders.
- **What surprised me / lesson**:
  - The `rounding` step can't tell "rounded up" from "already whole" when whole-day rounding is off, so a 48h outage reads "rounds up to 2 days". Fixing it needs a shared-type flag, which the session wasn't allowed to add. Contract sessions should list every consumer's needs, not just the producer's.
  - The review caught "72h00m30s rounds up to 4 days" looking wrong; hours now show seconds.

### 09 — gaiia mappers and live data source

- **Prompt file**: `09-live-datasource.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/09-live-datasource-v1 (parallel with 06–07; cherry-picked)
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 5 files changed, +961 / −0 (~339 code, the rest tests)
- **Commit**: feat(api): add gaiia mappers and live data source
- **What it produced**: mappers from generated gaiia types to shared domain types, the `DataSource` interface, and the live implementation (paginated impacted accounts, at most 4 concurrent account fetches, typed `DataSourceError`). A read-only smoke run against the sandbox listed both incidents and mapped 9 accounts / 13 subscriptions without errors.
- **What surprised me / lesson**:
  - `ListIncidents` has no impacted-account count, so the session counts with one extra query per incident; the operation file was outside its allowed files. Allowed-file lists should include the operation a session obviously needs to adjust.
  - Drop-or-fail decisions it made: orphan subscriptions dropped; inconsistent incident dates fail (and are left out of the list); a missing impacted account fails.

### 07 — Note and CSV builders

- **Prompt file**: `07-notes-csv.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/07-notes-csv-v1 (parallel with 09–10; cherry-picked)
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 8 files changed, +413 / −25 (~160 code, the rest tests)
- **Commit**: feat(core): add note and csv builders
- **What it produced**: `runRef`, `buildNoteHtml` (HTML-escaped, `[JV-POC]` prefix, per-currency totals) and `buildCsv` (RFC 4180, CRLF), both paying `deltaCents` when set.
- **What surprised me / lesson**:
  - The prompt said the note's line text comes from `explainLine`, while SPEC's note example uses a short formula. The two instructions disagreed; the session followed the prompt. Prompts that cite a SPEC example and a helper should check they agree.
  - A provider hiccup mid-run made the session look finished before it had committed. Check `git log` before reading a "completed" status as done.
  - The review raised CSV formula injection (names starting with `=`, `+`, `-`, `@`), which SPEC doesn't cover.

### 10 — Mock data source and selection

- **Prompt file**: `10-mock-datasource.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/10-mock-datasource-v1 (parallel with 07; cherry-picked)
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 7 files changed, +323 / −0 (~113 code, the rest tests and fixture JSON)
- **Commit**: feat(api): add mock data source and data source selection
- **What it produced**: a fixture-backed mock `DataSource` (Zod-validated, in-memory notes, "run `pnpm seed`" errors) and `createDataSource(env)` picking live or mock.
- **What surprised me / lesson**:
  - One check run failed with vitest worker-start timeouts while three sessions and the coordinator's own checks ran at once (load ~7). Parallel sessions compete for CPU; a rerun passed.
  - Mock is stricter than live in two places (fails the whole list on one bad incident; checks the account on note create).

### 11 — Seed incident A

- **Prompt file**: `11-seed-incident-a.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/11-seed-incident-a-v1
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 14 files changed, +650 / −3 (~310 TypeScript + ~70 GraphQL; generated code and tests not counted)
- **Commit**: feat(seed): seed incident a on existing sandbox accounts
- **What it produced**: `pnpm seed` creates or finds `[JV-POC] Fiber cut — Riverside node` (`incident_6tYLvSh5o8VCrYmUoX3Mu6`, RESOLVED, HIGH, 2026-11-03 06:00Z → 2026-11-06 06:00Z) and impacts 11 existing accounts, one per required trait. The second run reports no changes; the update path was checked live.
- **What surprised me / lesson**:
  - Lint's type-aware rules need a tsconfig covering every `.ts` file, so the session added `scripts/tsconfig.json` outside its allowed files. Prompts that add a new source folder should allow its tsconfig.
  - pnpm read `--env-file` as its own flag until the script used `exec --`.

### 12 — Seed test customers and subscriptions

- **Prompt file**: `12-seed-customers.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/12-seed-customers-v1
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 11 files changed, +1133 / −2 (~440 TypeScript + GraphQL; generated code and tests not counted)
- **Commit**: feat(seed): seed test customers and subscriptions
- **What it produced**: seed accounts and subscriptions found again by exact name. The billing-cycle probe failed (`DISABLED_BILLING_CYCLE_NEEDS_PENDING_STATUS`), so as the prompt ordered, only `[JV-POC] Seed 01 — Active plan` (#10077) and `[JV-POC] Seed 06 — Pending plan` (#10078) exist, both `PENDING`; the `ACTIVE`/`SUSPENDED` cases and `customPercent` (no percentage discount product in the sandbox) are skipped and listed on every run.
- **What surprised me / lesson**:
  - The probe-first instruction paid off: the session stopped cleanly instead of working around the constraint.
  - Live `createAccount` needs `languagePreference`, which introspection hides, so the session patched `docs/schema.graphql` outside its allowed files. Also undocumented: US addresses need a `county`, accounts need the `Facilities Location` custom field.
  - Over budget (~440 lines); the review found no part worth cutting.

### 13 — Seed incident B and `--resolve`

- **Prompt file**: `13-seed-incident-b.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/13-seed-incident-b-v1
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 11 files changed, +324 / −35
- **Commit**: feat(seed): seed incident b with a resolve flag
- **What it produced**: `[JV-POC] Seeded customers outage` (`incident_dnxZhFJF2qwmdtaZrdYrAH`, `ONGOING`, started 2026-12-13T15:03:56Z) on both seed accounts, and `pnpm seed --resolve` (resolves only when ongoing and ≥ 4h old). Incident A/B helpers were de-duplicated.
- **What surprised me / lesson**:
  - The prompt derived B's start from `activatedAt`, which session 12's failed probe left null on every line. The session fell back to `assignedAt` − 2h, which matches SPEC Decision 13. A prompt written before a probe should say what to do on each probe outcome.
  - B credits $0 until the billing cycle can be enabled on the seed accounts.

### 14 — Offline fixtures and note storage check

- **Prompt file**: `14-fixtures.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/14-fixtures-v1
- **Outcome**: accepted (by the coordinator, under the human's hand-off through session 14)
- **One-shot**: yes
- **Diff stats**: 17 files changed, +2266 / −5 (mostly fixture JSON; ~190 hand-written)
- **Commit**: feat(seed): snapshot offline fixtures for mock mode
- **What it produced**: byte-stable fixtures for incidents A, B, the larger existing incident and a synthetic edge-case incident (all 13 SPEC worked examples, checked by a test that runs the engine on it); `pnpm seed --check-notes` verifies note storage.
- **What surprised me / lesson**:
  - gaiia strips HTML comments from notes, so the visible `Ref:` dedupe key in SPEC is the right design. Verifying with one real write was worth it.
  - The review moved the note check behind a flag because it writes to a non-`[JV-POC]` account on every run. Prompts that ask for a one-off live check should say "one-off" explicitly.

### 15 — App factory and ISP credit policy

- **Prompt file**: `15-api-policy.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/15-api-policy-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 7 files changed, +140 / −4
- **Commit**: feat(api): load and serve the isp credit policy
- **What it produced**: `loadPolicy` (missing file → defaults, invalid file → error naming file and key), `GET /api/policy`, `config/credit-policy.json`, `CREDIT_POLICY_FILE` override.
- **What surprised me / lesson**:
  - First session run on Codex (gpt-6.1-terra): about 4 minutes, small clean diff. Its sandbox has no network, so it reused the main checkout's `node_modules` instead of `pnpm install`; Codex sessions can't do live gaiia work.
  - It ran `/self-review` by reading the skill file, but its summary skipped the fixed/rejected/deferred breakdown. Prompts for Codex should restate the summary format.

### 16 — Incident read routes

- **Prompt file**: `16-api-incidents.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/16-api-incidents-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 7 files changed, +221 / −5
- **Commit**: feat(api): add incident list and context routes
- **What it produced**: `GET /api/incidents` and `GET /api/incidents/:id/context` with a 60 s context cache, one error handler (404 / 503 / 502), and a clean startup error when no data source is available.
- **Process edits folded in**: agent rules moved from `CLAUDE.md` to `AGENTS.md` (Codex reads it; `CLAUDE.md` imports it), with provider-neutral subagent and review wording and a no-network rule. Prompts 16 and 21 gained notes for known traps (startup error, `explainLine` throwing).
- **What surprised me / lesson**:
  - Codex again (about 5 minutes). With `AGENTS.md` in place it listed what the review fixed, rejected and deferred without being told twice.
  - The error handler turns every non-domain error into 502, including Fastify's own 4xx. Prompt 18 now says to keep those.

### 17 — Idempotent note writer

- **Prompt file**: `17-note-writer.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/17-note-writer-v1
- **Outcome**: accepted
- **One-shot**: no (one follow-up: the review step was blocked)
- **Diff stats**: 2 files changed, +134 / −0
- **Commit**: feat(api): add idempotent note writer
- **What it produced**: `writeNotes`: per-account `created` / `already-existed` / `failed`, dedupe on the visible `Ref:` key, concurrency 4, fixed failure message.
- **Process edits folded in**: `AGENTS.md` now says to run the self-review subagent on the session's own model.
- **What surprised me / lesson**:
  - Codex followed the self-review skill literally and tried to launch a Claude Sonnet reviewer, which its sandbox refused. One follow-up told it to use a native Codex subagent. Provider-specific details in shared skills leak into other agents.
  - Ran in parallel with 19; accepted by cherry-pick because `main` had a process commit on top.

### 19 — Web: API client and incident list

- **Prompt file**: `19-web-incidents.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/19-web-incidents-v1
- **Outcome**: accepted
- **One-shot**: yes (a mid-run note told it to keep the review on its own model)
- **Diff stats**: 6 files changed, +302 / −25
- **Commit**: feat(web): add api client and incident list
- **What it produced**: typed, Zod-parsed fetchers with an `HttpError`; incident table with loading/empty/error states; `?incident=<id>` routing without a router library.
- **What surprised me / lesson**:
  - Codex's sandbox also blocks local sockets, so it can't run `pnpm dev:mock` for the browser check; the coordinator has to run UI acceptance checks.
  - Ran in parallel with 17; accepted by cherry-pick.

### 18 — Approval endpoint

- **Prompt file**: `18-approval-api.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/18-approval-api-v1
- **Outcome**: accepted
- **One-shot**: yes (a mid-run coordinator note allowed adding the `@oca/core` dependency)
- **Diff stats**: 5 files changed, +213 / −0
- **Commit**: feat(api): add approval endpoint with csv export
- **What it produced**: `POST /api/incidents/:id/approve`: fresh context, 409 for ongoing incidents and total mismatches, notes via `writeNotes`, CSV and file name in the response; Fastify 4xx errors keep their status.
- **Process edits folded in**: prompt 20 now allows adding `@oca/core` to `apps/web`.
- **What surprised me / lesson**:
  - The prompt planned to import `computeCredits` but never let the session add `@oca/core` to `apps/api`. The coordinator caught it mid-run. Prompts that first use a workspace package should list its `package.json` and the lockfile.
  - Ran in parallel with 19 and 20; accepted by cherry-pick.

### 20 — Web: review state, header and totals

- **Prompt file**: `20-web-review-state.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/20-web-review-state-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 9 files changed, +247 / −13
- **Commit**: feat(web): add review state, header and totals
- **What it produced**: `useReviewState` (credits computed in the browser, exclusions, `setPolicy`/`basePolicy` for E3), review page header with provisional banner, totals bar, `formatMoney`.
- **What surprised me / lesson**:
  - Three review rounds on Codex caught real issues (COP precision, a stale clock for ongoing incidents, state lost on a failed refetch).
  - Totals summing now exists twice (approve route and this hook), both with a key cast. A shared helper in `@oca/core` would remove both.
  - Ran in parallel with 18; both touched `pnpm-lock.yaml` in separate importer blocks, and the cherry-pick applied cleanly.

### 21 — Web: credit review table

- **Prompt file**: `21-web-review-table.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/21-web-review-table-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 4 files changed, +296 / −2
- **Commit**: feat(web): add credit review table
- **What it produced**: `ReviewTable`: one row per account with credit, short explanation and exclude checkbox; expandable subscription lines with `explainLine` text (falls back to "Explanation unavailable"); delta columns only when E1 data exists.
- **What surprised me / lesson**:
  - The browser acceptance step can't run in Codex's sandbox; component tests cover the toggle-updates-totals behaviour instead.

### 22 — Web: approve action and CSV download

- **Prompt file**: `22-web-approve.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/22-web-approve-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 5 files changed, +309 / −8
- **Commit**: feat(web): add approve action with csv download
- **What it produced**: `approve()` client with typed 409 errors; `ApproveButton` with a modal confirmation (included/excluded counts, totals, note count) and a Blob CSV download.
- **Process edits folded in**: prompt 23 now carries the small client cleanups below.
- **What surprised me / lesson**:
  - Codex's review passes missed small leftovers (a `get` alias, an `init ? fetch(url, init) : fetch(url)` branch, inline `import()` types). Rather than reject a working session, the next prompt that touches those files cleans them up.

### 23 — Web: approval results and stale data

- **Prompt file**: `23-web-approval-result.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23-web-approval-result-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 5 files changed, +243 / −36
- **Commit**: feat(web): show approval results and handle stale data
- **What it produced**: `ApprovalResult` (per-account note status, download again, safe retry), a totals-mismatch prompt that reloads context with `?fresh=1`, and the session 22 client cleanups.
- **What surprised me / lesson**:
  - Folding small cleanups into the next prompt that owns those files worked: one extra step, no extra session.
  - The core feature (sessions 01–23) is complete. Sessions 15–23 ran on Codex in about 45 minutes, with 17 ∥ 19 and 18 ∥ 20 in parallel.

### 23a — UI foundation with Tailwind

- **Prompt file**: `23a-ui-foundation.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23a-ui-foundation-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 11 files changed, +420 / −113
- **Commit**: feat(web): add tailwind foundation, dark mode and restyled incident list
- **What it produced**: Tailwind v4 with semantic tokens and dark mode (system/light/dark toggle, no flash), `ui/` building blocks, a new app shell and incident list.
- **Process edits folded in**: Tailwind packages added by the coordinator (Codex has no network); sessions 23a/23b added to `PLAN.md` after the human asked for better styling; prompt 23b gained fixes from the coordinator's screenshots.
- **What surprised me / lesson**:
  - The human found the "plain and readable" UI ugly; the plan never had a design pass. A styling session belongs right after the first usable UI, before extensions add more screens.
  - Codex can't see a browser, so the coordinator took two screenshots (light, dark). They caught what tests can't: a table that scrolls sideways at 1280 px and unreadable durations.

### 23b — Restyle review and approval screens

- **Prompt file**: `23b-ui-review-approval.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23b-ui-review-approval-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 11 files changed, +350 / −309
- **Commit**: feat(web): restyle review and approval screens
- **What it produced**: review header, sticky totals card, account table, approval dialog and results on the shared building blocks; one date/duration formatter (`Nov 3, 2026, 06:00 UTC`, `3d 0h`); no CSS modules left.
- **What surprised me / lesson**:
  - It touched `App.tsx` and `index.css` outside its list (to drop the light-only wrapper and legacy styles) and said so. Both were needed.
  - Two coordinator screenshots (light, dark) confirmed the result; the 23a issues (sideways scroll, long durations) are gone.

### 23e — Reset approval notes for repeat testing

- **Prompt file**: `23e-seed-reset-notes.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23e-seed-reset-notes-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 8 files changed, +181 / −13
- **Commit**: feat(seed): add a flag to reset approval notes
- **What it produced**: `pnpm seed --reset-notes` deletes only notes containing `[JV-POC] Outage credit approved` and `Ref: OC-` on the impacted accounts of incidents A and B; per-note errors don't stop the run; flag combinations are rejected.
- **Process edits folded in**: sessions 23c–23e added to `PLAN.md` after the human's UI review (layout shift, unclear explanations, vague approval wording, no search/sort, no way to re-test approvals).
- **What surprised me / lesson**:
  - The human asked "does writing a note mean reimbursing?". The spec answered it (no credit mutation exists), but the UI never did. Product limits that shape the flow belong in the UI copy, not only in SPEC.
  - Codex wrote a live-only script without network access, tested against a fake client; the live run is left to the human.

### 23c — Review table that reads at a glance

- **Prompt file**: `23c-review-table-ux.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23c-review-table-ux-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 4 files changed, +293 / −31
- **Commit**: feat(web): make the review table visual and stable
- **What it produced**: fixed columns (no shift, Exclude stays on expanded rows), plan badges, a formula per credited line built from its steps (`$36.99/mo × 3 of 30 days = $3.70`), reason badges for $0 lines, animated expand/collapse with reduced-motion support.
- **Process edits folded in**: prompt 23d gained two small fixes from the coordinator's screenshot.
- **What surprised me / lesson**:
  - Building the visual from the structured `steps` (session 03's design) made this cheap; parsing the sentence would have been fragile.
  - Ran in parallel with 23e; accepted by cherry-pick.

### 23d — Clear approval wording, search and sort

- **Prompt file**: `23d-approval-copy-search-sort.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23d-approval-copy-search-sort-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 9 files changed, +395 / −34
- **Commit**: feat(web): explain approval effects and add search and sort
- **What it produced**: the approval dialog lists who gets a credit (note + CSV), who is owed $0 and why, who is excluded, and that billing applies credits from the CSV; search, status filter and sortable headers on both tables; "Details" toggle for the long explanation.
- **What surprised me / lesson**:
  - The dialog now answers the human's "why 9 notes for 11 accounts?" on screen. Checked with one coordinator screenshot.

### 23f — Review header, totals and dialog polish

- **Prompt file**: `23f-review-header-polish.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23f-review-header-polish-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 8 files changed, +140 / −54
- **Commit**: feat(web): polish review header, totals and dialog motion
- **What it produced**: `Start (UTC)`/`End (UTC)` headers; back link above a page-title header with one meta line and bold duration; totals as a stats strip; dialog animates on close too.
- **Process edits folded in**: session 23f added to `PLAN.md` from the human's screenshot feedback.
- **What surprised me / lesson**:
  - Visual hierarchy problems ("it looks off") are hard for the human to name and easy to fix once translated into concrete layout rules (what's a title, what's meta, what's a stat). The prompt did that translation.

### 23g — Table toolbars and $0 accounts

- **Prompt file**: `23g-table-toolbar-zero-credit.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23g-table-toolbar-zero-credit-v1
- **Outcome**: accepted
- **One-shot**: no (one mid-run note from the human: credited vs not-credited badges; one follow-up after the coordinator's screenshot: broken search input, always-visible sort arrows, weak badge contrast, "0 plan credited")
- **Diff stats**: 9 files changed, +346 / −79
- **Commit**: feat(web): add table toolbars and set apart accounts owed nothing
- **What it produced**: `SearchInput` and `SegmentedControl` in `ui/`; one header style for sortable and plain columns; totals strip with Credited / No credit owed / Excluded (by you); $0 rows muted with no checkbox; plan badges grouped by name and credit state (green for credited, outlined for not).
- **Process edits folded in**: session 23g added to `PLAN.md`.
- **What surprised me / lesson**:
  - The first commit passed every test but the search input rendered broken (icon above a 22 px input). Tests can't catch layout; the screenshot did. For UI sessions the coordinator's screenshot is the real acceptance check.
  - The human suggested counting $0 accounts as "excluded"; the coordinator kept "excluded" for the user's own choice and added a separate "No credit owed" count instead, and said so.

### 23h — Quieter badges

- **Prompt file**: `23h-quieter-badges.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23h-quieter-badges-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 3 files changed, +5 / −5
- **Commit**: style(web): quieter, squarer badges
- **What it produced**: badges with small rounded corners instead of pills; credited plan badges neutral gray (fill vs outline instead of green vs outline).
- **Process edits folded in**: session 23h added to `PLAN.md`.
- **What surprised me / lesson**:
  - The human asked to fold this into "the next session", which was session 24 (pure `core` logic). It ran as its own tiny session in parallel with 24 instead, so each commit stays about one thing.

### 24 — E1 groundwork: credit deltas against prior runs

- **Prompt file**: `24-run-deltas.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/24-run-deltas-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 3 files changed, +343 / −0
- **Commit**: feat(core): compute credit deltas against prior runs
- **What it produced**: `applyPriorRuns` (per-subscription, per-currency deltas; excluded accounts in earlier runs don't count as credited) and `detectIncidentChanges` (window moves, accounts added/removed), unwired until 27–28.
- **What surprised me / lesson**:
  - Codex's review rounds found two real edge cases the prompt didn't list: equal instants in different ISO formats, and a currency change on a subscription. Both now have tests.
  - Ran in parallel with 23h; accepted by cherry-pick.

### 25 — E2 groundwork: draft customer notices

- **Prompt file**: `25-notice-drafts.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/25-notice-drafts-v1
- **Outcome**: accepted
- **One-shot**: no (stopped once on a contract gap: an SMS that can't fit 160 characters; the coordinator chose a fallback)
- **Diff stats**: 3 files changed, +275 / −0
- **Commit**: feat(core): draft customer credit notices
- **What it produced**: `draftNotices`: email or SMS from communication preferences, skip reasons, the optional required contact subscription, SMS ≤ 160 with name truncation and a generic fallback; malformed contact data skips one account instead of failing the batch.
- **What surprised me / lesson**:
  - Codex stopped correctly ("if a shared type is wrong, stop") on a case that can't happen in practice (several currencies on one account). The project's "fall back, don't fail" rule settled it; that rule could be stated in `AGENTS.md` so sessions apply it without asking.

### 26 — E1 groundwork: run store and run routes

- **Prompt file**: `26-run-store.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/26-run-store-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 4 files changed, +228 / −0
- **Commit**: feat(runs): add sqlite run store and run routes
- **What it produced**: `RunStore` interface, a null store, a `node:sqlite` store (run + lines in one transaction, Zod-parsed on read) and the two read routes; not wired into the app yet.
- **Process edits folded in**: `AGENTS.md` now states the "tolerate unexpected data" rule (fall back, never fail a batch), after session 25 had to stop and ask about it.
- **What surprised me / lesson**:
  - It ran in parallel with 25 although `PLAN.md` lists 25 as its dependency: the files don't overlap, so the order in the plan was stricter than needed.

### 27 — Extension seams: API

- **Prompt file**: `27-api-seams.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/27-api-seams-v1
- **Outcome**: accepted
- **One-shot**: no (stopped once on a design conflict between partial note failures and saving runs; the coordinator chose "save only when all notes succeed")
- **Diff stats**: 4 files changed, +205 / −26
- **Commit**: refactor(api): wire run store into context and approval routes
- **What it produced**: `buildApp` takes a `RunStore` and registers the run routes; the context route attaches prior runs after the cache and falls back to `[]` if they can't be read; approval applies prior runs, numbers the run, and saves it once every note succeeded.
- **Process edits folded in**: prompt 27 gained the cache-order and run-read fallback notes before it ran.
- **What surprised me / lesson**:
  - The partial-failure conflict was a real gap in SPEC (re-running fills gaps vs. a new run number per approval). Codex's review found it before any code shipped.
  - Remaining limitation (logged): if inputs change between a partial failure and its retry, existing R1 notes can differ from the saved run.

### 23k — Small dev-experience fixes

- **Prompt file**: `23k-dev-experience.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23k-dev-experience-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 6 files changed, +89 / −5
- **Commit**: chore(web): build alone, fail fast and refresh ongoing incidents
- **What it produced**: the web build resolves workspace sources (no prebuilt `dist` needed), one retry after 1 s, a 60 s refresh while an incident is ongoing, seeding facts in `docs/api-notes.md`.
- **Process edits folded in**: the human's pass over the decision log: `SPEC.md` note example and comment-stripping fact updated; session 30 replays a cherry-pick instead of making a merge commit (`AGENTS.md`, `PLAN.md`, prompt 30, `ORCHESTRATOR.md`); stale codegen line fixed; `@types/node` pinned to Node 22; prompts 23i–23l written and 29a/29b given their leftovers.
- **What surprised me / lesson**:
  - Most of the 68 logged decisions were either already settled or small fixes; batching them into a few themed sessions was cheaper than deciding them one by one as they came up.

### 23l — Seed more test incidents on existing accounts

- **Prompt file**: `23l-seed-more-incidents.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23l-seed-more-incidents-v1
- **Outcome**: accepted
- **One-shot**: no (one follow-up: the 3-hour outage was under the 4-hour policy minimum; changed to 5 hours)
- **Diff stats**: 8 files changed (+ 4 fixture files refreshed by the coordinator's live seed run)
- **Commit**: feat(seed): add three incidents on existing accounts
- **What it produced**: three `[JV-POC]` incidents on existing sandbox accounts, 5 accounts each: a 5-hour outage (rounds up to 1 day), a month-boundary outage, and an ongoing one. Live seed run created them; a second run changed nothing. Fixture credits: $9.92, $29.64, $29.64.
- **What surprised me / lesson**:
  - The human ruled that demos must not depend on seeded customers (blocked by the billing cycle). Existing accounts plus new `[JV-POC]` incidents give realistic data without that limit.
  - Codex caught that my requested 3-hour outage fell under the policy's 4-hour minimum. Prompts that ask for a demo case should check it against the policy defaults.

### 23i — Core hardening: totals, CSV safety, warnings

- **Prompt file**: `23i-core-hardening.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23i-core-hardening-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 18 files changed, +252 / −91
- **Commit**: fix(core): harden totals, csv output, explanations and end-date warnings
- **What it produced**: `sumTotals` in core (both hand-written sums and their casts gone); CSV cells escaped against formula injection; BOM on the downloaded file; `explainLine` falls back to a generic sentence; a `missingEndDate` warning on credit lines, shown as a badge.
- **What surprised me / lesson**:
  - The review refined the warning text: "credited for the full outage" is false for partial or zero-credit lines, so those get a shorter factual message.
  - Ran in parallel with 23k and 23l; accepted by cherry-pick.

### 23j — API hardening: tolerant data, clearer errors, policy edits recorded

- **Prompt file**: `23j-api-hardening.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23j-api-hardening-v1
- **Outcome**: accepted
- **One-shot**: no (it stopped at the start because item 1, removing the gaiia client cast, also touches the seed scripts; that item moved to session 23m)
- **Diff stats**: 19 files changed, +336 / −84
- **Commit**: fix(api): tolerate bad gaiia data, clarify errors, record policy edits
- **What it produced**: unreadable accounts and incidents are dropped with warnings in both live and mock modes; the review page shows them; the incident list reads `totalCount` in one query; errors log only known codes; note failures name their cause; the approve response is validated; an edited policy is marked in notes and the CSV.
- **What surprised me / lesson**:
  - Codex stopped after 35 seconds on a scope problem instead of trying. Listing every caller of a changed signature in "Files you may touch" avoids that.
  - The last review round caught that gaiia error codes are external data too, so only known codes are logged.

### 28 — Extension seams: web

- **Prompt file**: `28-web-seams.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/28-web-seams-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 8 files changed, +131 / −4
- **Commit**: refactor(web): add extension panels for runs, notices and policy editor
- **What it produced**: `useReviewState` applies prior runs; three empty panels (runs, notices, policy editor) are rendered once in `ReviewPage`, so the parallel extensions never edit it; the ownership table copied into `AGENTS.md`.
- **Process edits folded in**: session 23m (gaiia response parsing) added to `PLAN.md`.
- **What surprised me / lesson**:
  - Seams built before the parallel group keep each extension inside folders it owns; this session was small and had no review findings.

### 23m — Parse gaiia responses instead of casting them

- **Prompt file**: `23m-gaiia-client-parse.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/23m-gaiia-client-parse-v1
- **Outcome**: accepted (partial by design)
- **One-shot**: no (stopped once after only reading; a follow-up told it to implement and allowed a split)
- **Diff stats**: 12 files changed, +316 / −99
- **Commit**: fix(api): parse gaiia responses instead of casting them
- **What it produced**: `request` takes a schema; the live data source validates each response and each account separately (a malformed account is dropped with a warning). The seed scripts call a clearly named `requestUncheckedForSeed` for now; giving them schemas is a known follow-up (dev tooling only, not on the app path).
- **What surprised me / lesson**:
  - Twice in a row Codex ended a session after reading the code, without trying, when the change crossed many files. An explicit "nothing is blocking you; here is the approach and an allowed split" got it done in four minutes.

### 29b — E2: customer notices panel

- **Prompt file**: `29b-customer-notices.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/29b-customer-notices-v1 (base `5f0a581`, shared with 29a and 29c)
- **Outcome**: accepted
- **One-shot**: yes (one coordinator note: delete the seam test)
- **Diff stats**: 5 files changed, +168 / −42
- **Commit**: feat(notices): preview customer credit notices by channel
- **What it produced**: a "Customer notices (preview — nothing is sent)" panel with counts by channel, a channel badge per account and a full-message preview; the email text rewritten as a short letter with a proper date in the subject.
- **Process edits folded in**: the three extension prompts now point at the `ui/` building blocks; 29a may edit `approve.ts` for its delta-text helper.
- **What surprised me / lesson**:
  - Session 28's seam test asserted that all three panels render nothing, so every extension broke it. Seam tests that the next sessions must invalidate should be avoided, or each extension told up front to delete them. All three deleted it; identical deletions apply cleanly.

### 29c — E3: policy editor with live preview

- **Prompt file**: `29c-policy-editor.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/29c-policy-editor-v1 (base `5f0a581`)
- **Outcome**: accepted
- **One-shot**: no (stopped once: the seam test, and a 0–72h input range that contradicted the prompt's own 100h test; the coordinator set 0–168)
- **Diff stats**: 3 files changed, +368 / −39
- **Commit**: feat(web): add policy editor with live credit preview
- **What it produced**: a collapsible "Credit policy" panel editing every policy value with Zod validation, a "modified" badge and reset; totals recompute on every valid edit; approval sends the edited policy (and 23j marks it in notes and CSV).
- **What surprised me / lesson**:
  - The prompt contradicted itself (max 72h, test with 100h). Codex flagged it instead of guessing.
  - Cherry-picked onto 29b without conflicts, as the ownership table intended.

### 29a — E1: credit runs and recalculation

- **Prompt file**: `29a-credit-runs.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/29a-credit-runs-v1 (base `5f0a581`)
- **Outcome**: accepted
- **One-shot**: no (stopped twice on scope: exporting a core helper, then the seam test; a coordinator note allowed both)
- **Diff stats**: 17 files changed, +388 / −68
- **Commit**: feat(runs): persist credit runs and show run history
- **What it produced**: the SQLite run store switched on (`RUNS_DB_PATH`, default `data/credit-runs.sqlite`), a change banner and past-runs panel, unreadable stored runs skipped, the delta wording moved to core, the review refreshed after a successful approval, and no CSV download while a note failed (the run isn't saved yet).
- **What surprised me / lesson**:
  - All three extensions applied with no conflicts, so session 30 didn't run. The seams (27, 28) and the ownership table did their job.
  - The coordinator's mock check: run 1 credited $9.92; after moving the incident end one day later, run 2 wrote 5 new notes and credited only the $9.86 difference.
  - The screenshot showed what tests can't: once a run covers everything, rows say "No credit owed" instead of "Already credited". That interaction between E1 and the $0 rows (23g) is session 31's job.

## Entry template

Copy this block for each session run, accepted or rejected. For a rejected attempt, add a new entry for the next version rather than editing the old one.

```markdown
### 33a — Notice templates, notice in notes, shorter explanations

- **Prompt file**: `33a-notices-explain-core.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33a-notices-explain-core-v1 (base `7e25a49`)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 11 files changed, +202 / −58
- **Commit**: feat(core): add notice templates, notice in notes and shorter explanations
- **What it produced**: editable notice templates with placeholders, `notices` on the approve request, the notice text in each note, `policySettingsSchema`, and explanations that mention rounding only when it raised the credited time.
- **What surprised me / lesson**:
  - The human's UI review turned into a redesign (33a–33e), planned before 31 because 31 would have touched the same files.
  - The review caught a floating-point rounding check that reported rounding on a 23-minute outage.

### 33b — Saved policies and notices on approve (API)

- **Prompt file**: `33b-api-policy-notices.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33b-api-policy-notices-v1 (base `e041dac`)
- **Outcome**: accepted
- **One-shot**: yes (one coordinator fix folded in)
- **Diff stats**: 8 files changed, +254 / −17
- **Commit**: feat(api): save credit policies and record notices on approve
- **What it produced**: a `policy_settings` table (global and per-incident overrides, invalid rows fall back), `GET/PUT/DELETE` policy routes with `source`, `/api/policy` kept policy-only for the current web, and approve writing each notice into its note and reporting the channel.
- **What surprised me / lesson**:
  - The session's own review made a retry fail when an existing note had different notice text. After a partial failure and an edited wording, the run could then never save. The coordinator changed it back: an existing note counts as `already-existed`, since that notice already "went out".

### 33d — Account rows: plans, credited time, hover details

- **Prompt file**: `33d-web-account-rows.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33d-web-account-rows-v1 (base `e041dac`, cherry-picked)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 3 files changed, +283 / −251
- **Commit**: feat(web): show plans and credited time with hover details
- **What it produced**: plan-name badges with "+N" overflow, a credited-time column with ranges, full explanations in an accessible hover/focus popover (portalled so the table doesn't clip it), expand only for multi-plan accounts, and "Already credited" rows.
- **What surprised me / lesson**:
  - The totals strip lives in `ApproveButton.tsx`, outside the session's files, so the "Already credited" totals group moved to 33e. The prompt's "ask instead of editing" escape hatch worked as intended.

### 33c — Review tabs and editable notices

- **Prompt file**: `33c-web-review-tabs.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33c-web-review-tabs-v1 (base `e041dac`, cherry-picked after 33b and 33d without conflicts)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 10 files changed, +606 / −178
- **Commit**: feat(web): split review into accounts and notices tabs
- **What it produced**: accessible "1. Accounts / 2. Customer notices" tabs, email and SMS template editors with placeholder chips and an SMS counter, per-customer overrides kept across recalculations, final notices sent with approve, and History moved into the header.
- **What surprised me / lesson**:
  - Over the 300-line budget (about 450 hand-written lines), mostly the notices editor. Accepted: it's one cohesive screen.
  - Screenshots showed polish left for 33e: the "nothing is sent" line is in plain view, previews take a full card each, dates read "Nov 3 06:00, 2026", and skipped customers lack account numbers.

### 33f — Approval steps, already-credited totals, notices polish

- **Prompt file**: `33f-web-approval-steps.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33f-web-approval-steps-v1 (base `285e1f9`)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 8 files changed, +230 / −111
- **Commit**: feat(web): show approval steps and polish notices
- **What it produced**: a pre-approve summary ("Credit 5 accounts · Notify 3 customers"), per-account "1. Account credited / 2. Email sent" steps with ⓘ tooltips, the CSV-blocked reason, an "Already credited" totals group, collapsed notice previews with account numbers, and natural notice dates.
- **What surprised me / lesson**:
  - 33e was split into 33e (policy dialog) and 33f before launch; the combined prompt had grown past one session's budget once the 33c/33d leftovers were added.
  - Coordinator mock check on Northfield: an edited email template reached all three previews, approval showed both steps per account, and the five accounts moved to "Already credited". Result rows still lack account numbers (two "Shawn McIntyre" rows), queued for 31.

### 33e — Policy settings dialog

- **Prompt file**: `33e-web-policy-dialog.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33e-web-policy-dialog-v1 (base `285e1f9`, cherry-picked after 33f without conflicts)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 8 files changed, +448 / −344
- **Commit**: feat(web): add policy settings dialog
- **What it produced**: a gear in the app header for the global policy, and a gear next to the incident title for its override, with a "Custom policy" badge. The dialog has grouped settings with plain labels, ⓘ explanations and toggle chips. The review now computes from the incident's effective saved policy, and the old expandable panel is gone.
- **What surprised me / lesson**:
  - `Popover` portals to `body`, which renders behind a modal `<dialog>`, so the session used an in-dialog tooltip for setting help.
  - Coordinator mock check: a minimum of 5 h saved on Riverside survived a reload, and the API reported `source: incident`. The override was deleted afterwards.

### 33g — Simpler account rows

- **Prompt file**: `33g-web-account-rows-simpler.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33g-web-account-rows-simpler-v1 (base `ef8df3f`)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 4 files changed, +156 / −83
- **Commit**: feat(web): simplify account rows and explanations
- **What it produced**: the "Credited time" column was removed. Explanations are now one sentence in words ("3 days of $57.99/mo (30-day period)"), and accounts with several plans show a "2 plans credited · 1 not credited" summary that expands into one line per plan.
- **What surprised me / lesson**: the human's second UI pass ("hard to read") cut more than it added: one column fewer, no formulas in the table, and details on demand.

### 33i — Policy dialog visual hierarchy

- **Prompt file**: `33i-web-policy-dialog-hierarchy.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33i-web-policy-dialog-hierarchy-v1 (base `ef8df3f`)
- **Outcome**: accepted
- **One-shot**: yes (two items steered in mid-session)
- **Diff stats**: 2 files changed, +239 / −142
- **Commit**: style(web): clarify policy dialog hierarchy
- **What it produced**: tinted section panels with small uppercase headings, muted one-line help under each label, a header and a sticky footer, switches for on/off settings, an "Unknown" label, "Remove custom policy" (shown only with an override), a pointer to the top-bar default, and click-outside to cancel.
- **What surprised me / lesson**: requests the human made while the session was still running went in through `t3_thread_send` steering and landed in the same commit.

### 33h — Notices table, placeholder sidebar, Approve on top

- **Prompt file**: `33h-web-notices-table.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33h-web-notices-table-v1 (base `ef8df3f`, cherry-picked after 33g and 33i without conflicts)
- **Outcome**: accepted
- **One-shot**: yes (two items steered in mid-session)
- **Diff stats**: 8 files changed, +445 / −244
- **Commit**: feat(web): show notices as a table with a placeholder sidebar
- **What it produced**:
  - A placeholder column with example values and click-to-copy.
  - Notice previews as an expandable table, with skipped customers as rows.
  - Approve both in a top action bar and at the bottom.
  - "⚙ Credit policy" as a bordered button at the end of the totals strip and in the top bar.
  - Tooltips that flip below their trigger and stay on screen.
- **What surprised me / lesson**:
  - The session saw an API test fail once on a SQLite lock during parallel test startup; a rerun passed, and the cause wasn't investigated.
  - The preview table's four equal columns leave the message cramped; queued for 31.

### 33j — One totals bar above the tabs (plus the human's live polish)

- **Prompt file**: `33j-web-action-bar.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33j-web-action-bar-v1 (base `e8b9f51`)
- **Outcome**: accepted
- **One-shot**: yes for the prompt; then 12 follow-up turns the human sent directly in the session thread, each amending the commit
- **Diff stats**: 7 files changed, +312 / −184
- **Commit**: feat(web): show one totals bar above the review tabs
- **What it produced**:
  - One totals bar above the tabs, with the settings button next to the tab's primary action ("Next: review notices" or "Approve").
  - From the human's follow-ups:
    - Placeholder pills with a copy icon that turns into a checkmark.
    - A customer message editor with labels above the fields and Edit / Done (primary) next to Reset to template (secondary), with icons.
    - Icon-only settings buttons.
    - A wider Message column.
    - Previews that start from the real first line.
- **What surprised me / lesson**:
  - Driving the session thread directly worked well for small visual tweaks: fast loops, one amended commit.
  - It also went outside the prompt's file list (`notices/`). The coordinator read the thread before accepting, since the diff alone looked like scope creep.

### 33k — The default policy is the config file

- **Prompt file**: `33k-default-policy-in-config.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33k-default-policy-in-config-v1 (base `231554c`)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 12 files changed, +130 / −83
- **Commit**: feat(policy): save the default policy to the config file
- **What it produced**: the top-bar ⚙ now edits `config/credit-policy.json` directly, with an atomic write and queued saves, and there's no reset. The policy source is now `default | incident`. The config path is injectable, so tests write to a temp copy.
- **What surprised me / lesson**: the human picked fewer layers over a safety net ("there shouldn't be a reset, it's their default"). The "ISP policy" name was the coordinator's, and naming a hidden baseline confused more than it helped.

### 33l — Pin the totals bar while scrolling

- **Prompt file**: `33l-web-sticky-totals.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/33l-web-sticky-totals-v1 (base `231554c`, cherry-picked after 33k)
- **Outcome**: accepted, plus a two-line coordinator fix
- **One-shot**: yes
- **Diff stats**: 3 files changed, +215 / −50
- **Commit**: feat(web): pin the totals bar while scrolling
- **What it produced**: a sticky totals bar on both tabs with a 12 px gap and a stronger shadow when pinned (`IntersectionObserver` sentinel). Tall wrapped bars aren't pinned.
- **What surprised me / lesson**: each parallel session was green alone, but together two of 33l's new tests still mocked the policy source `config`, which 33k had just renamed to `default`. Running the full checks after every cherry-pick, not only after each merge, is what caught it.

### 31 — Cross-extension integration pass

- **Prompt file**: `31-integration.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/31-integration-v1 (base `92570e5`)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 9 files changed, +389 / −11 (mostly tests)
- **Commit**: test: add cross-extension integration tests
- **What it produced**:
  - Web and API integration tests: a saved incident policy flows into notices and the run, notices follow `deltaCents`, and edited notices reach the approve request and the notes.
  - Account numbers on approval result rows, and no "· 0 not credited".
  - API tests on in-memory SQLite, which removes the shared-file lock seen in 33h.
  - Customer notice edits are dropped when the credit data under them changes.
- **What surprised me / lesson**:
  - The prompt was written before the 33-series redesign and was rewritten twice as the coordinator collected findings; the "Found by the coordinator" list worked as a running backlog.
  - Known limit: for an ongoing incident the totals change every minute, so a per-customer edit is reset. Approval is blocked for ongoing incidents anyway.
  - Coordinator mock check on Riverside: approval showed "Account credited" plus "Email sent" or "No notice: Opted out" with account numbers, and all nine accounts moved to "Already credited".

### 32 — Docs humans can read

- **Prompt file**: `32-docs.v1.md`
- **Date**: 2026-12-13
- **Branch / worktree**: session/32-docs-v1 (base `53932b5`)
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 5 files changed (README rewritten, full journal moved to `prompts/JOURNAL.md`, new summary in `prompts/README.md`)
- **Commit**: docs: readable readme and journal summary
- **What it produced**: a ~100-line README (tour, credit rules table, architecture, real vs. simulated, next steps), a one-page build story with a session table and lessons, and an archive note on top of `PLAN.md`. The coordinator added the three screenshots, taken in mock mode on the Riverside incident.
- **What surprised me / lesson**: the human asked for docs "humans can feasibly read"; giving the session hard line limits (150 and 120 lines) and moving the long records to linked archives worked better than asking it to trim.

### 34 — Reset test data from the UI

- **Prompt file**: `34-reset-test-data.v1.md`
- **Date**: 2026-12-14
- **Branch / worktree**: session/34-reset-test-data-v1
- **Outcome**: accepted
- **One-shot**: yes
- **Diff stats**: 21 files changed, +428 / −8
- **Commit**: feat: reset test data from the ui
- **What it produced**: a "Reset test data" button and `POST /api/test-data/reset`. It deletes the app's approval notes on `[JV-POC]` incidents, then clears runs and per-incident policies; if a deletion fails, nothing local is cleared. The note-matching rule moved to `packages/core` so the seed script and the route share it.
- **What surprised me / lesson**: the session's typecheck passed in its worktree but failed on `main`: `scripts/` imported `@oca/core` by package name, which only resolved through the worktree's own `node_modules`. The coordinator switched it to a relative import like the other scripts. Run the full checks on `main` after every merge, not only in the session.

### NN — <session title>

- **Prompt file**: `NN-slug.vK.md`
- **Date**: YYYY-MM-DD
- **Branch / worktree**: session/NN-slug-vK
- **Outcome**: accepted | rejected
- **One-shot**: yes | no (accepted on vK after K-1 rejections)
- **Diff stats**: N files changed, +X / −Y
- **Commit**: <`git log --oneline main..<branch>`, exactly one line>   (accepted only)
- **What it produced**: <one or two lines>
- **Rejected because**: <the human's reason, verbatim>   (rejected only)
- **Changed in the next version**: <what vK+1 adds, removes or clarifies, and why>   (rejected only)
- **What surprised me / lesson**: <one or two lines>
```
