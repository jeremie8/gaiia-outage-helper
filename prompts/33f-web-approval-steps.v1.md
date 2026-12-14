# Session 33f: Approval steps, "Already credited" totals, notices polish

Outage Credit Assistant POC. Read `AGENTS.md`, `packages/shared/src/dto.ts` (`noteResultSchema.notice`), `apps/web/src/features/{approval,notices}/`, `apps/web/src/features/review/ReviewTable.tsx`, `apps/web/src/ui/`, `packages/core/src/notices/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Approval shows what the agent "did" for each account: credited, and notified. The UI reads like a real product; the fact that both are only notes in gaiia sits behind ⓘ tooltips.

Session 33e runs in parallel and owns `features/policy-editor/`, `ReviewPage.tsx`, `useReviewState.ts` and `App.tsx`; don't edit them.

Don't add packages.

## Do

1. **Approval dialog and result** (`features/approval/`).
   - Before approving, the dialog lists what will happen: "Credit N accounts" and "Notify M customers (E by email, S by SMS)".
   - After approving, each account row shows two steps with status icons: **1. Account credited** and **2. Email sent** (or "SMS sent", or "No notice: <reason>"). Use `note.notice` from the response.
   - Each step has an ⓘ tooltip (reuse `Popover` from `apps/web/src/ui/`). For example: "Recorded as a note on the account in gaiia; billing applies the credit from the CSV" and "Saved in the account note; this demo doesn't send messages".
   - A failed note shows step 1 as failed with its message, and step 2 as not done.
   - **CSV with a failed note.** When a failed note blocks the CSV, say why: "Retry the failed notes to get the CSV". Don't silently hide the button.
2. **"Already credited" in the totals.**
   - Accounts whose credit prior runs already cover are counted in their own "Already credited" group in the totals strip (in `ApproveButton.tsx`) and the approval summary. They are not counted under "No credit owed".
   - Reuse the coverage check 33d added in `ReviewTable.tsx` (export it, or move it to a small module in `features/review/`) rather than writing a second one.
3. **Notices tab polish.**
   - Remove the visible "Notices are previews; nothing is sent." line. Put that fact behind an ⓘ tooltip next to the templates heading.
   - Customer previews are compact. Show one row per customer with:
     - name and account number;
     - channel badge and recipient;
     - the first line of the message.

     Clicking a row expands it to the full text and "Edit for this customer". Six full cards push Approve far down.
   - Skipped customers show their account number (several accounts share a display name).
   - Dates in notices read naturally, e.g. "Nov 3, 2026 at 06:00 UTC", not "Nov 3 06:00, 2026". The values come from `draftNotices` in `packages/core/src/notices/`; change them there and update its tests.
4. **Tests:**
   - the pre-approve summary counts;
   - the result shows both steps per account with the right channel;
   - a failed note shows the step failure and the CSV reason;
   - an account covered by prior runs is counted as "Already credited";
   - previews start collapsed and expand on click;
   - the date format in a filled notice.

## Files you may touch

`apps/web/src/features/{approval,notices}/**`, `apps/web/src/features/review/ReviewTable.tsx` (export only) and new files under `features/review/`, `apps/web/src/ui/**` (new files only), `packages/core/src/notices/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- (Coordinator) `pnpm dev:mock`: edit a notice, approve; the result shows "Account credited" and "Email sent", and the note text contains the edited email.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): show approval steps and polish notices`.
