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
