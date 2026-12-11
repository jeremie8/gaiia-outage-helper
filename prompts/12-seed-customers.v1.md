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
