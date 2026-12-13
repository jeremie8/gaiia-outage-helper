# Session 23c: Review table that reads at a glance

Outage Credit Assistant POC. Read `AGENTS.md`, `packages/shared/src/credit.ts` (credit lines and their `steps`), `packages/core/src/credits/explain.ts`, `apps/web/src/ui/` and `apps/web/src/features/review/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The account table is easy to scan: no layout jumps, plan names stand out, and each line's credit is shown as a short visual formula instead of a sentence. Expanding feels smooth.

Don't add packages. Plain CSS transitions and Tailwind only.

## Do

1. **Stable layout.** Expanding a row must not shift columns left or right, and the Exclude column must stay visible on expanded rows. Give the table fixed column widths (`table-layout: fixed` with a `<colgroup>`), and make expanded subscription rows use the same columns (an empty or aligned cell under Exclude; no `colSpan` that drops it). Long text wraps inside its cell.
2. **Plan badges.** Product (plan) names render as a neutral `Badge` wherever they appear in the table, so a plan is visually distinct from explanation text.
3. **Visual explanation**, built from the line's structured `steps`, not by parsing the `explainLine` sentence:
   - Credited line: `[Plan badge] $57.99/mo × 3 of 30 days = $5.80`, with small muted chips for the parts that matter (for example "rounded up to whole days", "capped at 100%", "custom price"). Keep the full `explainLine` sentence available in the expanded row as secondary text or a `title`, so nothing is lost.
   - Not-credited line: `[Plan badge]` plus a reason badge in plain words (`Pending status`, `Discount product`, `Equipment`, `Unknown status`, `Unknown currency`, and so on: one label per `notCredited` reason, with a generic "Not credited" fallback for any reason the UI doesn't know).
   - Collapsed account row: a one-line summary such as `2 of 3 plans credited` with the plan badges, instead of "expand for details".
   - If a line's steps are missing or malformed, fall back to the existing "Explanation unavailable" text; never crash.
   - Put the step-to-visual mapping in one small module in `features/review/` with its own unit test.
4. **Animations**: expand/collapse animates height and opacity (CSS grid-rows or max-height transition, about 150–200 ms); the chevron rotates; rows have a subtle hover transition; excluding a row fades it. Everything respects `prefers-reduced-motion: reduce` (no motion).
5. Tests: expanded rows keep the Exclude column (same number of cells as the header); a credited line shows its formula; each known not-credited reason maps to its label and an unknown one falls back; the summary counts credited plans; malformed steps fall back. Existing tests keep passing.

## Files you may touch

`apps/web/src/features/review/**`, `apps/web/src/ui/**`, `apps/web/src/index.css` (motion utilities only), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: on the Riverside incident, expanding a row doesn't shift columns, Exclude stays visible, and each line reads as a formula or a reason badge. The coordinator checks this with screenshots.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): make the review table visual and stable`.
