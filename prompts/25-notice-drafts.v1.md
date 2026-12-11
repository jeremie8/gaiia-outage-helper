# Session 25: E2 groundwork: draft customer notices

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` section "E2 — Customer notices" and "Decisions" item 11, `packages/shared/src/` (`Notice`, `Account`, `CreditResult`) and `packages/core/src/`. E2's pure logic lands before the parallel group so its parallel session stays small. Nothing calls it yet.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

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
