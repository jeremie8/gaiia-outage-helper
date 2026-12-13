# Session 23d: Clear approval wording, search and sort

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Problem", "Notes and idempotency", "Out of scope"), `apps/web/src/ui/`, `apps/web/src/features/{incidents,review,approval}/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The user knows exactly what approving does, and can find and order incidents and accounts.

Don't add packages.

## Do

1. **Approval dialog wording.** Replace the bare counts with what will happen, per group:
   - "**N accounts get a credit.** For each, a note is added to the account in gaiia with the amount and a reference, and a row is added to the CSV."
   - "**M included accounts are owed $0** (list each with its reason badge from the review table). Nothing is written for them." Show this group only when M > 0.
   - "**K accounts excluded** by you. Nothing is written for them." Only when K > 0.
   - A short muted line: "gaiia's API can't apply credits directly. Billing applies them from the CSV; the note tells support the credit is on its way."
   - The totals and the Confirm/Cancel buttons stay.
2. **Result view wording** matches: "Note added" / "Note already there (not duplicated)" / "Failed: …", and the CSV download is described as "the file billing uses to apply credits".
3. **Incident list**: a search box (incident name, case-insensitive), a status filter (All / Resolved / Ongoing), and sortable column headers (name, status, start, duration, impacted accounts). Default order stays the API's (resolved first, newest first). Sort state shows in the header (`aria-sort`) with a small arrow.
4. **Review table**: a search box (account name or readable id) and sortable headers for account name and credit. Searching or sorting never changes totals or exclusions; a "Showing X of Y accounts" hint appears while a search is active.
5. Keep the search/sort logic in small pure helpers (one per table, or one shared) with unit tests.
6. Small fixes from the 23c screenshot, in the review table: write "1 plan credited" / "All 2 plans credited" / "1 of 3 plans credited" instead of "1 of 1 plans credited"; in expanded lines, hide the long `explainLine` sentence behind a small "Details" toggle (collapsed by default) so the formula stands alone.
7. Animations consistent with session 23c: the dialog fades and scales in, the backdrop fades; respects `prefers-reduced-motion`.
8. Tests: the dialog shows the right three groups and counts for a context with credited, $0 and excluded accounts; search filters both tables; sort toggles ascending/descending and sets `aria-sort`; filtering the review table doesn't change totals.

## Files you may touch

`apps/web/src/features/{incidents,review,approval}/**`, `apps/web/src/ui/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: on the Riverside incident the dialog says 9 accounts get a credit and 2 are owed $0 with their reasons; both tables search and sort. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): explain approval effects and add search and sort`.
