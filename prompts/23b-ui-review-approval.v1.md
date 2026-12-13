# Session 23b: Restyle review and approval screens

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/index.css`, `apps/web/src/ui/` and `apps/web/src/features/{review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The review and approval screens use the same clean admin-dashboard look as the incident list, in light and dark mode, with the building blocks from session 23a. Behaviour doesn't change.

Don't add packages. Use the tokens and `apps/web/src/ui/` building blocks; add a building block there only if two places need it.

## Do

1. Review header: a card with the incident name, a status badge, the window and duration as muted text, and a back link. The provisional banner becomes a warning `Alert`.
2. Totals bar: a sticky card at the top of the review with one large figure per currency, the included/excluded account counts, and the Approve button aligned right.
3. Review table: inside a card; numbers right-aligned with tabular figures; the expand control is a clear chevron button; expanded subscription lines are indented on a muted background; zero-credit lines muted with their reason; excluded rows struck through and dimmed; delta columns styled like the others.
4. Approval: the confirmation dialog is a centered panel with a dimmed backdrop, a clear summary list, a primary "Confirm approval" and a secondary "Cancel". The result view is a card with per-account status badges (created = success, already existed = neutral, failed = danger with the message), "Download CSV again" as a secondary button, and the retry note. The totals-mismatch prompt is a warning `Alert` with its reload button.
5. Loading and error states use the shared building blocks.
6. Fixes from the 23a screenshots, in the incident list and the review header alike: the incident table must fit at 1280 px without horizontal scrolling (it currently hides "Impacted accounts"); dates read like `Nov 3, 2026, 06:00 UTC`; durations over 48 h read like `3d 0h` (`694d 12h` for the old sandbox incident). Put the date and duration formatters in one small module under `apps/web/src/` and use it in both places.
7. Delete `features/review/*.module.css` and any other CSS module left; the app has no CSS modules after this session.
8. Readable at 375 px wide: tables scroll inside their card, the totals card wraps.
9. Tests keep passing (add one for the formatters); adjust a test only where the markup it queries changed, and say which in your summary.

## Files you may touch

`apps/web/src/features/review/**`, `apps/web/src/features/approval/**`, `apps/web/src/features/incidents/**`, `apps/web/src/ui/**`, a date/duration format module under `apps/web/src/`, `apps/web/src/index.css` (tokens only if one is missing), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: the review page, the approval dialog and the result view look consistent with the incident list in light and dark mode. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): restyle review and approval screens`.
