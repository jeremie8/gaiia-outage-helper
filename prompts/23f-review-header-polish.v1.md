# Session 23f: Review header, totals and dialog polish

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/ui/`, `apps/web/src/dateTime.ts` and `apps/web/src/features/{incidents,review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The top of the review page has a clear visual hierarchy, dates don't repeat "UTC" on every cell, and the approval dialog animates both when opening and when closing. Feedback from the human's review of the current UI.

Don't add packages.

## Do

1. **UTC in headers, not cells.** In the incident list, the column headers read `Start (UTC)` and `End (UTC)` and the cells drop the `UTC` suffix (`Nov 3, 2026, 06:00`). Add a formatter variant without the suffix in `dateTime.ts` rather than string-trimming.
2. **Review header.**
   - "← Back to incidents" moves out of the card and sits above it as a small muted link.
   - The header is a page title, not a boxed card: incident name (largest text on the page) with the status badge beside it.
   - One meta line under the title: `Nov 3, 2026, 06:00 → Nov 6, 2026, 06:00 UTC (**3d 0h**)`, with the duration in bold and "UTC" once at the end. Ongoing incidents read `… → now UTC (**5h 39m**, ongoing)`.
   - The provisional warning `Alert` stays, below the meta line.
3. **Totals card**, laid out as a stats strip:
   - left: a small muted label "Total credit" above the amount in large, bold, tabular figures; several currencies sit side by side, each with its code as the small label;
   - middle: two small stats separated by a vertical divider, "Included" and "Excluded", each a muted label over a number;
   - right: the Approve button, vertically centered.
   - Consistent padding with the other cards; it stays sticky and wraps cleanly at 375 px.
4. **Dialog animation on open and close.** Opening fades and scales the panel in and fades the backdrop; closing (Cancel, Escape, backdrop click if supported, or after a successful approval) plays the reverse before the dialog unmounts or `close()` is called. About 150 ms; no motion under `prefers-reduced-motion`. Keep focus handling and Escape behaviour as they are.
5. Tests: incident list headers say `Start (UTC)`/`End (UTC)` and cells have no `UTC`; the meta line shows the window with the bold duration; the totals strip shows label, amount and the two counts; the dialog closes on Cancel and on Escape (assert it ends up closed; don't assert timings). Existing tests keep passing; adjust only where the markup they query changed, and say which.

## Files you may touch

`apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`, `apps/web/src/dateTime.ts` and its test, `apps/web/src/index.css` (animation utilities only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: the review page top reads as title → meta line → totals strip; the dialog animates in and out. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): polish review header, totals and dialog motion`.
