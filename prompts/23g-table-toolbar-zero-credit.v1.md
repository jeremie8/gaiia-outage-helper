# Session 23g: Table toolbars and $0 accounts

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/ui/` and `apps/web/src/features/{incidents,review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Search, filters and sortable headers look like part of the design, and accounts owed $0 are visibly set apart so "11 included, 9 notes" never needs explaining. Feedback from the human's review of the current UI.

Don't add packages. Icons are inline SVG.

## Do

1. **Toolbar building blocks in `ui/`**, used by both tables:
   - `SearchInput`: a full-height input with a magnifier icon inside on the left, a placeholder (`Search incidents…`, `Search accounts…`), no visible label (`aria-label` instead), rounded border, focus ring in the accent color, and a clear (×) button when it has text. Same height as buttons.
   - `SegmentedControl`: a pill group for the incident status filter (`All 4` / `Resolved 2` / `Ongoing 2`, counts in muted text), replacing the native `<select>`. Keyboard: arrow keys move between options; it is a radio group for assistive tech.
   - The toolbar sits in the card header row, to the right of the card title on wide screens and under it on narrow ones. Remove the separate toolbar row.
2. **Consistent headers.** Sortable and non-sortable headers share one style (the same uppercase, size, letter spacing, color). Sortable headers show their arrow only on hover/focus or when active; the active column's arrow is in the accent color.
3. **$0 accounts set apart** in the review table:
   - A third count in the totals strip: Credited · No credit owed · Excluded (by you). "Included" goes away. Excluded means only what the user excluded.
   - Rows owed $0 render muted with a "No credit owed" badge and their reason badge(s), sorted after credited rows by default, and have no exclude checkbox (nothing would be written for them anyway); their expand still works.
   - The approval dialog's groups use the same three words.
4. **Repeated plan badges** collapse: `Mega 250 ×3` instead of three identical badges; different plans stay separate.
5. Tests: search clear button empties the search; the segmented control filters and is operable by arrow keys; sortable and plain headers render the same header class; $0 rows have no checkbox and show "No credit owed"; the totals strip shows the three counts; identical plans collapse into one badge with a count. Existing tests keep passing; adjust only where the markup they query changed, and say which.

## Files you may touch

`apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: both tables have a polished toolbar; on Riverside the strip reads 9 credited · 2 no credit owed · 0 excluded. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add table toolbars and set apart accounts owed nothing`.
