# Session 31: Cross-extension integration pass

Outage Credit Assistant POC. Read `AGENTS.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3. All three extensions and the 33a–33e redesign (saved policies, notices tab, approval steps) are merged into `main`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Prove the extensions and the redesign work together, fix what doesn't, and remove seams nothing uses any more.

## Do

1. The features work together: a saved incident policy flows into notices and into the saved run; notices use `deltaCents` after a recalculation; the approve request carries the effective policy and the edited notices, the run stores the policy, and each note holds its notice.
2. Add one integration test per pair above (web tests with a fake API, or API tests via `app.inject`) in `apps/web/test/integration/` and `apps/api/test/integration/`.
3. Fix integration bugs in the smallest place possible. List every non-test file you change and why.
4. Re-read the code for dead seams: wiring from sessions 27–28 that's now unused must be gone.

## Found by the coordinator after 33f

- The approval result lists accounts by name only; two "Shawn McIntyre" rows look identical. Show the account number, as the table and notices do.

- The notices preview table splits its four columns equally, so Message gets ~260 px while Credit and Channel waste space. Size Account/Credit/Channel to content and give Message the rest.
- Account rows with only credited plans say "2 plans credited · 0 not credited"; drop the "· 0 not credited" part.
- An API test once failed on a SQLite lock during parallel test startup (seen in 33h). Find out whether tests share one database file and isolate them if so.

## Files you may touch

`apps/web/test/integration/**`, `apps/api/test/integration/**`; for integration fixes, any file under the three extensions' folders plus `apps/web/src/features/review/**` and `apps/web/src/features/approval/**`. Nothing else without explaining why.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: save an incident policy → totals and notices change → edit a notice → approve → run 1 in History → change fixture window → banner + deltas → approve → run 2 notes only for the delta.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `test: add cross-extension integration tests`.
