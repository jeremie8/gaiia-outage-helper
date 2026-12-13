# Session 21: Web: credit review table

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 2–3, "Explanations"), `packages/core/src/index.ts` and `apps/web/src/features/review/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The user sees per-account credits with explanations, and can exclude accounts with totals updating immediately. No approval yet.

## Do

1. `apps/web/src/features/review/ReviewTable.tsx`: one row per account (name, readable id, credit, short explanation, exclude checkbox), expandable to its subscription lines with the full explanation from `explainLine`.
   - Zero-credit lines are shown greyed with their reason.
   - Excluded rows are visibly struck through and drop out of totals immediately.
   - Render `previouslyCreditedCents`/`deltaCents` columns only when any line has them (E1 fills them).
2. Render it in `ReviewPage.tsx` below the totals bar.
   - If `explainLine` throws for a line (malformed data), show "Explanation unavailable" for that line; the table never crashes.
3. Accessible: real `<table>`, labelled checkboxes, keyboard expand/collapse.
4. Tests (`@testing-library/react`, fake fetch): selecting an incident shows rows; toggling exclude updates totals; expanded row shows the explanation text from `core`; zero lines show their reason; delta columns appear only when a line has `deltaCents`; expand works from the keyboard.

## Files you may touch

`apps/web/src/features/review/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: open http://localhost:5173, pick the `[JV-POC]` incident, toggle an account, totals change.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add credit review table`.
