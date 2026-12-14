# Session 31: Cross-extension integration pass

Outage Credit Assistant POC. Read `AGENTS.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3. All three extensions are merged into `main`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Prove the three extensions work together, fix what doesn't, and remove seams nothing uses any more.

## Do

1. The three features work together: an edited policy (E3) flows into notices (E2) and into the saved run (E1); notices use `deltaCents` after a recalculation (E1 + E2); the approve request carries the edited policy and the run stores it.
2. Add one integration test per pair above (web tests with a fake API, or API tests via `app.inject`) in `apps/web/test/integration/` and `apps/api/test/integration/`.
3. Fix integration bugs in the smallest place possible. List every non-test file you change and why.
4. Re-read the code for dead seams: wiring from sessions 27–28 that's now unused must be gone.

## Found by the coordinator after 29a–c (include these)

- When prior runs already cover an account, its row reads "No plans credited · No credit owed", and the totals strip counts it under "No credit owed". It should read "Already credited" (with the amount) and be counted separately, so "nothing left to pay" isn't confused with "never owed".
- The policy editor shows raw enum values (`ONE_TIME`, `INTERNET_PLAN`, `PENDING`). Show plain labels ("One-time", "Internet plan", "Pending"); keep the values in the data.
- With a failed note the CSV can't be downloaded (29a). The result view must say why ("Retry the failed notes to get the CSV") instead of hiding the button silently.

## Files you may touch

`apps/web/test/integration/**`, `apps/api/test/integration/**`; for integration fixes, any file under the three extensions' folders plus `apps/web/src/features/review/**` and `apps/web/src/features/approval/**`. Nothing else without explaining why.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: edit policy → totals and notices change → approve → run 1 listed → change fixture window → banner + deltas → approve → run 2 notes only for the delta.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `test: add cross-extension integration tests`.
