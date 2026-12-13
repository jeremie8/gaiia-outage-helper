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
