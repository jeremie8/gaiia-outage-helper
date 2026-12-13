# Session 30: Merge a conflicting extension

Outage Credit Assistant POC. Read `AGENTS.md`, `PLAN.md` ("Parallel extensions" and the merge-point table), and `SPEC.md` sections E1–E3.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Sessions 29a (E1 runs), 29b (E2 notices) and 29c (E3 policy editor) were built in parallel from the same commit. The orchestrator merges each accepted branch into `main`; when a merge conflicts, it aborts it and starts this session from the current `main`. Your one commit is the merge of one extension branch, with its conflicts resolved. This session is the only one allowed to run `git merge`, and only as described here.

## Do

1. Find the branch: `git branch --list 'session/29*' --no-merged HEAD`. Take the first by name. If there is none, stop without committing and say so.
2. `git merge --no-ff --no-commit <branch>`.
3. List conflicted files. For each, read both sides and the merge base (`git show :1:<path>`, `:2:`, `:3:`) and keep **both** extensions' behaviour. Never drop one side to make it compile.
4. Expected conflict spots are listed in PLAN.md's merge-point table. Anything outside that table: explain why it happened in your summary.
5. Run the review loop on your resolutions only (the conflicted files), not on the extension code the human already accepted.
6. `git add` the resolved files and commit the merge with the message below. If another `session/29*` branch is still unmerged, say so: the orchestrator runs this session again for it.

## Files you may touch

Conflicted files only. Nothing else without explaining why.

## Acceptance

- No conflict markers: `git grep -nE '^(<<<<<<<|=======|>>>>>>>)'` returns nothing.
- `HEAD` is a merge commit with two parents.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (which branch, each conflict and how you resolved it). Commit message: `chore: merge <branch>`.
