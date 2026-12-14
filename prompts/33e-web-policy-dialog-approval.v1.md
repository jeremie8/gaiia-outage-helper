# Session 33e: Policy settings dialog and approval result steps

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Credit policy"), `packages/shared/src/{policy,dto}.ts`, `apps/api/src/routes/policy.ts` (33b added saved global and per-incident policies), `apps/web/src/features/{policy-editor,review,approval}/`, `apps/web/src/App.tsx`, `apps/web/src/ui/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The credit policy moves out of the page into a settings dialog:
- a gear in the app header sets the default for all incidents;
- a small gear on each incident sets an override.

Approval then shows what the agent "did" for each account: credited, and notified.

Don't add packages.

## Do

1. **Policy dialog** (rework `features/policy-editor/` into a dialog, and remove the expandable panel from the review page).
   - **Opening it:**
     - The app header gear (with a tooltip, "Credit policy for all incidents") edits the global policy.
     - A small gear button next to the incident title ("Credit policy for this incident") edits the override. Its scope line says whether this incident uses the default or its own policy.
   - **Labels.** Group settings in short sections: "Who qualifies", "How much", "Notices". Every setting gets a plain label and an ⓘ tooltip explaining its effect in one sentence, with an example. Enum values show plain labels ("One-time", "Internet plan", "Pending"), and the values stay in the data.
   - **Inputs.** Use checkbox chips or toggles instead of raw checkboxes in a row. Number inputs show their unit.
   - **Saving.** Save goes through the 33b endpoints, then refetches. Per incident: "Use default policy" clears the override; globally: "Reset to ISP policy". A "Custom policy" badge shows next to the incident gear when an override exists.
   - The dialog animates open and closed like the approve dialog. Changes are previewed live in the review behind it only after Save, to keep things simple.
2. **Effective policy.** The review uses `GET /api/incidents/:id/policy`, not the global policy. `useReviewState` no longer owns an editable policy. Remove the code made unused, including the now-dead seams for the old panel.
3. **Approval result** (`features/approval/`).
   - Before approving, the dialog lists what will happen: "Credit N accounts" and "Notify M customers (E by email, S by SMS)".
   - After approving, each account row shows two steps with status icons: **1. Account credited** and **2. Email sent** (or "SMS sent", or "No notice: <reason>").
   - Each step has an ⓘ hover tooltip explaining it. For example: "Recorded as a note on the account in gaiia; billing applies the credit from the CSV" and "Saved in the account note; this demo doesn't send messages". The UI otherwise reads like a real product.
   - A failed note shows step 1 as failed with its message, and step 2 as not done.
   - **CSV with a failed note** (found by the coordinator). When a failed note blocks the CSV, say why: "Retry the failed notes to get the CSV". Don't silently hide the button.
4. **"Already credited" in the totals** (left over from 33d, which couldn't edit `ApproveButton.tsx`).
   - Accounts whose credit prior runs already cover are counted in their own "Already credited" group in the totals strip and the approval summary. They are not counted under "No credit owed".
   - Reuse the coverage check 33d added in `ReviewTable.tsx` (export it) rather than writing a second one.
5. **Notices tab polish** (found by the coordinator on screenshots after 33c).
   - Remove the visible "Notices are previews; nothing is sent." line. Put that fact behind an ⓘ tooltip next to the "Customer notices" heading, so the page reads like a real product.
   - Customer previews are compact: one row per customer (name, account number, channel badge, recipient, first line of the message), expanding to the full text and "Edit for this customer" on click. Six full cards push Approve far down.
   - Skipped customers show their account number (several accounts share a display name).
   - Dates in the default templates read naturally, e.g. "Nov 3, 2026 at 06:00", not "Nov 3 06:00, 2026". If the format lives in `packages/core` (`draftNotices` values), change it there and update its tests (allowed for this item only).
6. **Tests:**
   - the global and incident gears open the dialog in the right scope;
   - saving calls the right endpoint;
   - "Use default policy" clears the override;
   - labels never show raw enum values;
   - the result shows both steps per account with the right channel;
   - a failed note shows the step failure and the CSV reason;
   - an account covered by prior runs is counted as "Already credited".

## Files you may touch

`apps/web/src/features/**`, `apps/web/src/App.tsx`, `apps/web/src/ui/**`, `apps/web/src/api/**`, `packages/core/src/notices/**` (item 5 only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- (Coordinator) `pnpm dev:mock`:
  1. set a global policy, then an incident override;
  2. reload, and both persist;
  3. edit a notice and approve;
  4. the result shows credited plus email sent, and the note text contains the edited email.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add policy settings dialog and approval steps`.
