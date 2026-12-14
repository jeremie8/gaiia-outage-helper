# Session 33i: Policy dialog visual hierarchy

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/features/policy-editor/`, `apps/web/src/ui/`, `apps/web/src/index.css`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The human's verdict on the credit policy dialog from 33e: "hard to see what belongs to what section, due to everything being bold and at the same distance from each other". Section headings ("Who qualifies", "How much", "Notices") and setting labels look the same, and every gap is equal. Make the structure obvious at a glance. Behaviour doesn't change.

Sessions 33g and 33h run in parallel and own `features/review/`, `features/notices/`, `features/approval/` and `App.tsx`; don't edit them.

Don't add packages.

## Do

1. **Three clear levels.**
   - **Section headings:** a larger size, or small uppercase muted text with letter spacing. Each section sits in its own visually grouped block: a subtle divider or a lightly tinted panel with padding.
   - **Setting labels:** medium weight, normal size, not bold like the headings.
   - **Help text:** keep the ⓘ tooltips. Also add a one-line muted description under a label where it helps scanning. The tooltip keeps the longer explanation and example.
2. **Spacing rhythm.** Large gaps between sections, medium gaps between settings, small gaps between a label and its control. Settings inside a section must look closer to each other than to the next section.
3. **Header and footer.**
   - The title and the scope line ("This incident uses the default policy") form a header, separated from the body.
   - Save, Use default policy / Reset to ISP policy, and Cancel sit in a footer that stays visible (sticky) while the body scrolls.
   - The primary action (Save) is visually primary.
4. **Toggles under "How much".** "Round up affected time" and "Cap at one billing period" are on/off settings. Show them as switches or checkboxes with their label, not as chips that look like the multi-select chips above.
5. **Labels.** The fallback enum value shows as "Unknown" (capitalised), not "unknown".
6. **Dark and light themes** both look right. Use the existing color tokens.
7. **Tests:** keep the existing behaviour tests passing. Add one for the "Unknown" label and one checking the footer buttons are present while the body is scrollable (structure only, no pixel assertions).

## Files you may touch

`apps/web/src/features/policy-editor/**`, `apps/web/src/ui/**` (new files only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `style(web): clarify policy dialog hierarchy`.

## Coordinator addition (sent mid-session)

8. **Rename the incident-scope reset button.** "Use default policy" becomes "Remove custom policy".
   - Show it only when the incident has its own policy.
   - The scope line points to where the default is changed: "⚙ Credit policy in the top bar".
   - The global dialog keeps "Reset to ISP policy".
9. **Click outside cancels.** A backdrop click closes the dialog like Cancel, with the close animation. A drag that starts inside doesn't close it.
