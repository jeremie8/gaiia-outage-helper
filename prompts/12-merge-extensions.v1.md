# Session 12: Merge the three extensions

Outage Credit Assistant POC. Read `CLAUDE.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either: the human runs every `git merge` and every commit). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Context

Sessions 11a (E1 runs), 11b (E2 notices) and 11c (E3 policy editor) were built in parallel from the same commit, each committed by the human on its own branch. The human merges them into `main` one at a time with `git merge --no-ff <branch>`. You are started in one of two states; check with `git status`:

- **A merge is in progress with conflicts** (`git status` shows "You have unmerged paths"): resolve them.
- **No merge in progress** (all three branches already merged): do the integration pass only.

## Do

1. If a merge is in progress:
   - List conflicted files. For each, read both sides and the merge base (`git show :1:<path>`, `:2:`, `:3:`) and keep **both** extensions' behaviour. Never drop one side to make it compile.
   - Expected conflict spots are listed in PLAN.md's merge-point table. Anything outside that table: explain why it happened in your summary.
   - `git add` the resolved files (staging is allowed; committing is not). Then stop and tell the human to run `git commit` to conclude the merge, then merge the next branch and rerun this session if it conflicts.
2. Integration pass (always, after resolving or when nothing conflicts):
   - The three features work together: an edited policy (E3) flows into notices (E2) and into the saved run (E1); notices use `deltaCents` after a recalculation (E1 + E2); the approve request carries the edited policy and the run stores it.
   - Add one integration test per pair above (web tests with a fake API, or API tests via `app.inject`) in `apps/web/test/integration/` and `apps/api/test/integration/`.
   - Fix integration bugs in the smallest place possible. List every non-test file you change and why.
3. Re-read the diff for dead seams: stub code from session 10 that's now unused must be gone.

## Files you may touch

Conflicted files; `apps/web/test/integration/**`; `apps/api/test/integration/**`; for integration fixes, any file under the three extensions' folders plus `ReviewPage.tsx` and `useReviewState.ts`. Nothing else without explaining why.

## Acceptance

- No conflict markers: `git grep -nE '^(<<<<<<<|=======|>>>>>>>)'` returns nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: edit policy → totals and notices change → approve → run 1 listed → change fixture window → banner + deltas → approve → run 2 notes only for the delta.

Then stop. Summary (state you found, conflicts and how you resolved each), uncertainties, proposed commit message (`chore: merge extensions e1, e2 and e3` for a merge commit, or `test: add cross-extension integration tests` for the integration pass). No commit.
