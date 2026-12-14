# Session 33e: Policy settings dialog

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Credit policy"), `packages/shared/src/policy.ts`, `apps/api/src/routes/policy.ts` (33b added saved global and per-incident policies), `apps/web/src/features/{policy-editor,review}/`, `apps/web/src/App.tsx`, `apps/web/src/ui/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The credit policy moves out of the page into a settings dialog:
- a gear in the app header sets the default for all incidents;
- a small gear on each incident sets an override.

Session 33f runs in parallel and owns `features/approval/`, `features/notices/` and `ReviewTable.tsx`; don't edit them.

Don't add packages.

## Do

1. **Policy dialog** (rework `features/policy-editor/` into a dialog, and remove the expandable panel from the review page).
   - **Opening it:**
     - The app header gear (with a tooltip, "Credit policy for all incidents") edits the global policy.
     - A small gear button next to the incident title ("Credit policy for this incident") edits the override. Its scope line says whether this incident uses the default or its own policy.
   - **Labels.** Group settings in short sections: "Who qualifies", "How much", "Notices". Every setting gets a plain label and an ⓘ tooltip explaining its effect in one sentence, with an example. Enum values show plain labels ("One-time", "Internet plan", "Pending"), and the values stay in the data. Reuse the `Popover` from `apps/web/src/ui/` for tooltips.
   - **Inputs.** Use checkbox chips or toggles instead of raw checkboxes in a row. Number inputs show their unit.
   - **Saving.** Save goes through the 33b endpoints (`PUT`/`DELETE /api/policy` and `/api/incidents/:id/policy`; the global source is at `GET /api/policy/settings`), then refetches. Per incident: "Use default policy" clears the override; globally: "Reset to ISP policy". A "Custom policy" badge shows next to the incident gear when an override exists.
   - The dialog animates open and closed like the approve dialog. The review updates after Save; there is no live preview while editing.
2. **Effective policy.** The review uses `GET /api/incidents/:id/policy`, not the global policy. `useReviewState` no longer owns an editable policy. Remove the code made unused, including the old panel and its now-dead wiring. `ApproveButton` keeps receiving the policy as a prop, so 33f's files don't change.
3. **Tests:**
   - the global and incident gears open the dialog in the right scope;
   - saving calls the right endpoint and the review recomputes;
   - "Use default policy" clears the override;
   - labels never show raw enum values;
   - the "Custom policy" badge shows only with an override.

## Files you may touch

`apps/web/src/features/{policy-editor,review}/**` except `review/ReviewTable.tsx`, `apps/web/src/App.tsx`, `apps/web/src/ui/**` (new files only), `apps/web/src/api/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- (Coordinator) `pnpm dev:mock`: set a global policy, then an incident override; reload; both persist.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add policy settings dialog`.
