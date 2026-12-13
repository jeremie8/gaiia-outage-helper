# Session 30: Resolve a conflicting extension

Outage Credit Assistant POC. Read `AGENTS.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Sessions 29a (E1 runs), 29b (E2 notices) and 29c (E3 policy editor) were built in parallel from the same commit. The orchestrator cherry-picks each accepted extension onto `main`; when a cherry-pick conflicts, it aborts it and starts this session from the current `main`. Your one commit is that extension's commit replayed on `main` with its conflicts resolved, so `main` stays linear (no merge commits). This session is the only one allowed to run `git cherry-pick`, and only as described here.

## Do

1. Find the branch: `git branch --list 'session/29*' --no-merged HEAD`. Take the first by name. If there is none, stop without committing and say so. Its commit is `git log -1 --format=%H <branch>`.
2. `git cherry-pick --no-commit <commit>`.
3. List conflicted files. For each, read both sides and the base (`git show :1:<path>`, `:2:`, `:3:`) and keep **both** extensions' behaviour. Never drop one side to make it compile.
4. Expected conflict spots are listed in PLAN.md's merge-point table. Anything outside that table: explain why it happened in your summary.
5. Run the review loop on your resolutions only (the conflicted files), not on the extension code the human already accepted.
6. `git add` the resolved files and the rest of the cherry-picked changes, then `git commit -C <commit>` so the commit keeps the extension's own message. If another `session/29*` branch is still unapplied, say so: the orchestrator runs this session again for it.

## Files you may touch

The extension's files and the conflicted files. Nothing else without explaining why.

## Acceptance

- No conflict markers: `git grep -nE '^(<<<<<<<|=======|>>>>>>>)'` returns nothing.
- `HEAD` has exactly one parent and the extension's commit message.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (which branch, each conflict and how you resolved it).
