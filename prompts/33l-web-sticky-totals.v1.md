# Session 33l: Pin the totals bar while scrolling

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/features/approval/ApproveButton.tsx`, `apps/web/src/App.tsx` (header height) and `apps/web/src/index.css`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The totals bar (Total credit · Credited · … with ⚙ and Next/Approve) sits above the review tabs. When the agent scrolls down a long accounts or notices list, it should stay pinned near the top of the viewport on both tabs, so the totals and the primary action are always in reach.

Session 33k runs in parallel and owns `features/policy-editor/` and `apps/api`; don't edit them.

Don't add packages.

## Do

1. **Sticky bar.**
   - `position: sticky` with a small gap from the top of the viewport (about 12 px). It sits below the app header if the header is itself sticky; otherwise it pins at the gap.
   - Use a `z-index` above the table rows but below dialogs and tooltips.
   - It has an opaque background, so rows don't show through.
2. **Pinned look.** When pinned, the bar gets a slightly stronger shadow so it reads as floating. Detect this with an `IntersectionObserver` sentinel, not scroll listeners.
   - When the observer isn't available (jsdom), show the normal look and never throw.
   - Transitions respect `prefers-reduced-motion`.
3. **No layout jump.** The bar doesn't change height when it pins.
   - Table header rows that are themselves sticky (if any) must not hide under it.
   - Expanding a row, or opening the policy or approve dialog, still works while pinned.
4. **Narrow screens.** The bar wraps as today. If a wrapped bar would take more than about a third of the viewport height, don't pin it below the `sm` breakpoint.
5. **Tests:** the bar has the sticky class on both tabs; the pinned state toggles when the sentinel reports not-intersecting; nothing throws without `IntersectionObserver`.

## Files you may touch

`apps/web/src/features/{review,approval}/**` except `review/ReviewTable.tsx` (unless a sticky table header needs an offset), `apps/web/src/index.css`, `apps/web/src/ui/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): pin the totals bar while scrolling`.
