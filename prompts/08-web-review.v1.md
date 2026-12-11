# Session 08: Web — incident list and review table

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Scope → Core" 1–3, "Explanations"), `packages/shared/src/` and `packages/core/src/index.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A user picks an incident and sees the per-account credits computed in the browser by `@oca/core`, with explanations, exclude toggles and live totals. No approval yet.

## Do

1. `apps/web/src/api/client.ts`: typed fetchers for `GET /api/policy`, `GET /api/incidents` and `GET /api/incidents/:id/context`, responses parsed with the shared Zod schemas.
2. `apps/web/src/features/incidents/IncidentList.tsx`: table of incidents (name, status badge, severity, start, end, duration, impacted accounts). Resolved first. Loading, empty and error states. Click → review view (simple client-side routing with URL `?incident=<id>` is enough; no router library needed).
3. `apps/web/src/features/review/`:
   - `useReviewState.ts`: holds `context`, `basePolicy` (the ISP policy from `GET /api/policy`), `policy` (starts as `basePolicy`), `setPolicy`, `excludedAccountIds`, `toggleExcluded`; derives `result = computeCredits(context, policy, now)` with `useMemo`, and `includedTotalsByCurrency`. `setPolicy` and `basePolicy` are unused in this session but exported: E3 depends on them.
   - `ReviewPage.tsx`: header (incident name, window, duration, provisional banner if ongoing), totals bar, `ReviewTable`.
   - `ReviewTable.tsx`: one row per account (name, readable id, credit, short explanation, exclude checkbox), expandable to its subscription lines with the full explanation from `core`. Zero-credit lines are shown greyed with their reason. Excluded rows are visibly struck through and drop out of totals immediately. Render `previouslyCreditedCents`/`deltaCents` columns only when any line has them (E1 fills them).
   - Money formatted with `Intl.NumberFormat` per currency.
4. Keep styling plain and readable: CSS modules, a neutral palette, tabular numbers, sticky totals bar. Accessible: real `<table>`, labelled checkboxes, keyboard expand/collapse.
5. Tests (`@testing-library/react`, fake fetch): list renders and orders; selecting an incident shows rows; toggling exclude updates totals; expanded row shows the explanation text from `core`; error state renders on 502.

## Files you may touch

`apps/web/src/**`, `apps/web/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: open http://localhost:5173, pick the `[JV-POC]` incident, toggle an account, totals change.

Then stop. Summary, uncertainties, proposed commit message (`feat(web): add incident list and credit review table`). No commit.
