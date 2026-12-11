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
