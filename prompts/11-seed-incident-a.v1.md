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
