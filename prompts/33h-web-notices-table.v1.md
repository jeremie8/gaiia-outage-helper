# Session 33h: Notices tab as a table, placeholder sidebar, Approve on top

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/features/{notices,approval}/`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/ui/`, `packages/core/src/notices/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The human reviewed the notices tab after 33f and found it hard to read in three places:
- Placeholder chips that insert at the cursor are confusing.
- The previews are a stack of big cards.
- Approve is hard to find at the bottom.

Session 33g runs in parallel and owns `ReviewTable.tsx` and `visualExplanation.ts`; don't edit them.

Don't add packages.

## Do

1. **Placeholder sidebar.**
   - Layout: on wide screens, the email and SMS inputs sit on the left, with a narrow "Placeholders" column on the right. On narrow screens the column stacks below the inputs.
   - Each placeholder shows its token, e.g. `{amount}`, with an example value underneath, taken from the first included customer (e.g. "$7.40 USD").
   - Clicking a placeholder **copies it to the clipboard** (`navigator.clipboard.writeText`). It shows a brief "Copied" state and inserts nothing.
   - If the clipboard API is missing or fails, show "Copy failed — select and copy the text", and never throw.
   - Remove the old chip row and its "Choose a field, then insert a placeholder" hint.
2. **No info icons on this tab.** Remove the ⓘ next to the templates heading and its "Notices are previews; nothing is sent." tooltip. Keep the ⓘ on the approval result steps, which is where that fact belongs.
3. **Previews become a table.**
   - Columns:
     - Account (name and number).
     - Credit amount.
     - Channel badge: Email, SMS, Opted out, or No contact.
     - Message: one line, truncated with an ellipsis, starting after the greeting line.
   - Skipped customers are rows too, with their badge and an empty message. This replaces the separate "Skipped:" line.
   - Clicking a row expands it inline to the full text: subject and body, or the SMS. "Edit for this customer" and "Use template" live in that expanded area, as today.
   - Use the same table styling as the accounts table. No layout shift on expand.
4. **Approve on top.**
   - Put an action bar at the top of the notices tab with the totals summary and the Approve button.
   - Keep the bottom Approve as well, and have both open the same confirm dialog.
   - The accounts tab keeps its "Next: review notices" button. Also give it a top-right "Next: review notices" next to the table header, so a short page doesn't hide it.
5. **Tests:**
   - clicking a placeholder calls the clipboard and shows "Copied";
   - a failing clipboard shows the fallback message;
   - the example values come from the first customer;
   - skipped customers appear as table rows with their badge;
   - a row expands to the full text, and editing still overrides only that customer;
   - both Approve buttons open the dialog.

## Files you may touch

`apps/web/src/features/{notices,approval}/**`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/ui/**` (new files only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): show notices as a table with a placeholder sidebar`.

## Coordinator addition (sent mid-session)

6. **Policy button placement and look.**
   - Move the incident's credit-policy gear out of the title row. Put it right-aligned at the end of the totals strip.
   - Make it a bordered, slightly rounded button with the label "Credit policy", a pointer cursor, a hover background and a focus ring. Keep the "Custom policy" badge next to it.
   - Give the app header's global gear the same style (`App.tsx` allowed for this only).
7. **Tooltips stay on screen.** `ui/Popover.tsx` places the tooltip below the trigger when there's no room above, and clamps it horizontally with an 8 px margin on both sides.
