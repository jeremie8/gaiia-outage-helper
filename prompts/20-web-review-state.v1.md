# Session 20: Web: review state, header and totals

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md` ("Scope → Core" 1–3, "Architecture in one paragraph"), `packages/shared/src/`, `packages/core/src/index.ts` and `apps/web/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Opening an incident shows its review page: credits computed in the browser by `@oca/core`, a header and live totals. The table comes next session.

## Do

0. `apps/web` doesn't depend on `@oca/core` yet: add `"@oca/core": "workspace:*"` to `apps/web/package.json`, update `pnpm-lock.yaml` with `pnpm install --offline` (a workspace link needs no network), and adjust `apps/web/tsconfig*.json` references if the build needs it.
1. `apps/web/src/features/review/useReviewState.ts`: holds `context`, `basePolicy` (the ISP policy from `GET /api/policy`), `policy` (starts as `basePolicy`), `setPolicy`, `excludedAccountIds`, `toggleExcluded`; derives `result = computeCredits(context, policy, now)` with `useMemo`, and `includedTotalsByCurrency`. `setPolicy` and `basePolicy` are unused in this session but exported: E3 depends on them.
2. `apps/web/src/features/review/ReviewPage.tsx`: header (incident name, window, duration, provisional banner if ongoing) and a sticky totals bar. Loading and error states. It replaces the placeholder view from session 19.
3. Money formatted with `Intl.NumberFormat` per currency, in one small helper.
4. Keep styling plain and readable: CSS modules, a neutral palette, tabular numbers.
5. Tests: the hook computes the result from a fake context and policy; `toggleExcluded` drops an account from `includedTotalsByCurrency` and adding it back restores it; the page shows the header, the provisional banner for an ongoing incident, and totals per currency; error state on 502.

## Files you may touch

`apps/web/src/features/review/**`, `apps/web/src/App.tsx` (routing to the review page), `apps/web/package.json` and `apps/web/tsconfig*.json` (the `@oca/core` dependency only), `pnpm-lock.yaml`, a shared money-format helper under `apps/web/src/`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: opening the `[JV-POC]` incident shows its header and totals.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add review state, header and totals`.
