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
