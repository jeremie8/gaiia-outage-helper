# Session 33c: Review page as tabs, editable notices

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/features/{review,notices,approval,runs}/`, `apps/web/src/ui/`, `packages/core/src/notices/` and `packages/shared/src/dto.ts` (session 33a added notice templates and `notices` on the approve request).

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The review page follows the agent's real workflow:
1. **Accounts:** pick who is included.
2. **Customer notices:** check and edit the wording.
3. **Approve.**

The page should look like a real product. Session 33d (account rows) runs in parallel and owns `ReviewTable.tsx` and `visualExplanation.ts`; don't edit them.

Don't add packages.

## Do

1. **Tabs** in `ReviewPage.tsx`, built from a small accessible `Tabs` building block in `apps/web/src/ui/` (`role="tablist"`, arrow keys, `aria-selected`):
   - "1. Accounts" (the totals strip and the table).
   - "2. Customer notices" (with a count badge, e.g. "6 to notify").
   - Tab 1 ends with a primary "Next: review notices" button.
   - The Approve button lives at the end of tab 2. Keep a compact totals summary visible on both tabs.
2. **Notices tab** (`features/notices/`):
   - An email template editor (subject and body) and an SMS template editor.
   - Show the placeholder chips from 33a's list. Each has a hover tooltip with its description; clicking a chip inserts it at the cursor. The SMS editor shows a live character count against 160.
   - A "Reset to default wording" link.
   - Below: one preview per included customer, with the channel badge, the recipient, and the filled text.
   - Per customer: "Edit for this customer" turns that preview into an editable copy, which overrides the template for that account. "Use template" reverts it.
   - Skipped customers are listed compactly with their reason.
   - Excluded accounts don't appear.
3. **State.** The templates, per-customer overrides and the resulting notices live in review state, so they survive tab switches. The approve request sends `notices` (the final text per included account).
4. **History.** Replace the runs panel with a "History (n)" text button in the incident header. It opens the existing run list in a popover or dialog.
   - The "incident changed since the last run" banner stays on the page.
   - Hide the button when there are no runs.
5. **Motion.** Tab content fades in, and respects `prefers-reduced-motion`.
6. **Tests:**
   - tab switching with the keyboard;
   - editing the template updates every preview;
   - a per-customer edit overrides only that customer;
   - the approve request carries the final notices and leaves out excluded accounts;
   - "History" is hidden with no runs.

## Files you may touch

`apps/web/src/features/{review,notices,approval,runs}/**` except `review/ReviewTable.tsx` and `review/visualExplanation.ts`, `apps/web/src/ui/**`, `apps/web/src/api/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): split review into accounts and notices tabs`.
