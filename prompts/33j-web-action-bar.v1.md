# Session 33j: One totals bar above the tabs

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/features/approval/ApproveButton.tsx`, `apps/web/src/features/policy-editor/PolicyEditorPanel.tsx`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

After 33h, the totals strip ("Total credit · Credited · Already credited · No credit owed · Excluded") is repeated inside each tab. The "⚙ Credit policy" button floats in the middle of it, and "Next: review notices" sits on its own row. The human wants:
- **one** totals bar **above the tabs**;
- its actions grouped at the right end: "⚙ Credit policy" directly next to the tab's primary action.

Don't add packages.

## Do

1. **Totals bar above the tabs.** Render the strip once, between the incident header and the tab list. It shows the same numbers on both tabs. Remove the per-tab copies.
2. **Right-aligned actions** in that bar, in this order, with a small gap: `⚙ Credit policy`, then the primary action.
   - On "1. Accounts" the primary action is "Next: review notices", which switches to tab 2.
   - On "2. Customer notices" it is "Approve", which opens the existing confirm dialog.
   - The "Custom policy" badge stays just left of the policy button when an override exists.
3. **Remove the duplicates.** Drop the extra "Next: review notices" above the accounts table. Keep one at the bottom of the accounts tab and the Approve at the bottom of the notices tab, so a long page still ends with the next step.
4. **Narrow screens.** The totals wrap first; the two buttons stay together on one line.
5. **Tests:**
   - the totals bar renders once, outside the tab panels;
   - the primary action switches between "Next: review notices" and "Approve" with the tab;
   - Credit policy sits next to it;
   - both Approve buttons still open the dialog.

## Files you may touch

`apps/web/src/features/{review,approval,policy-editor}/**` except `review/ReviewTable.tsx`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): show one totals bar above the review tabs`.
