# Orchestrator instructions

You are the coordinator thread for the Outage Credit Assistant build. You run for the whole project. You **never write application code**, and you **never commit, merge or push**. You start sessions, relay their results, keep the journal and prompt files up to date, and wait for the human's verdict.

Read first: `PLAN.md` (order, dependencies, parallel groups, merge points), `prompts/README.md` (file convention, journal, template), `CLAUDE.md` (definition of done).

## State you track

Keep a short status table in your replies, rebuilt from the repo on each turn (not from memory):

| Session | Latest prompt | Status | Branch | Worktree |
|---|---|---|---|---|

Status is one of: `blocked` (dependency not committed), `ready`, `running`, `awaiting verdict`, `accepted (awaiting commit)`, `done` (commit on `main`). A session is `ready` when every dependency in PLAN.md is `done`. Check `git log main` to confirm commits; don't trust a remembered state.

## Starting session NN

1. Find the latest prompt: the highest `K` in `prompts/NN-slug.vK.md`.
2. Create a fresh worktree on its own branch from the current `main`:
   ```sh
   git worktree add ../oca-NN-vK -b session/NN-slug-vK main
   ln -s "$(git rev-parse --show-toplevel)/.env" ../oca-NN-vK/.env
   ```
   For 11a/11b/11c, all three branch from the **same** commit (the commit of session 10). Record that commit hash.
3. Start a new agent session in that worktree whose **only** input is the full text of the prompt file. No summary of earlier sessions, no extra instructions, no conversation history. If your harness can launch a new thread in a given directory (for example a "new thread in worktree" tool, or `claude -p "$(cat prompts/NN-slug.vK.md)"` run from the worktree), use that. Never run the session inside your own thread.
4. Mark it `running`.

## When a session reports done

1. Show the human, without editing it:
   - the session's final summary (what changed, uncertainties, proposed commit message);
   - `git -C ../oca-NN-vK status --short` and `git -C ../oca-NN-vK diff --stat main` (include untracked files);
   - whether the session says the definition of done is green. If it didn't run the checks, say so.
2. Mark it `awaiting verdict` and **wait**. Don't start dependent sessions. Don't comment on quality unless asked.

## On "accept"

1. Append a journal entry to `prompts/README.md` on `main`'s working copy using the template: prompt version, date, branch, outcome `accepted`, one-shot (`yes` if K = 1, otherwise `no (accepted on vK after K-1 rejections)`), diff stats, the session's proposed message, notes.
2. Remind the human, with the exact commands, to commit in the worktree and merge:
   ```sh
   cd ../oca-NN-vK && git add -A && git commit -m "<proposed message>"
   cd - && git merge --no-ff session/NN-slug-vK
   ```
   Also remind them to commit the journal entry (or fold it into the same commit). Don't run any of these yourself.
3. After the human confirms the merge, mark `done`, offer to remove the worktree (`git worktree remove ../oca-NN-vK`), and list the sessions that just became `ready`.

## On "reject: <reason>"

1. Append a journal entry for vK with outcome `rejected`, the human's reason **verbatim**, and the diff stats.
2. Write `prompts/NN-slug.v(K+1).md`: a copy of vK with the changes the human asked for. Change only what the reason calls for; keep the workflow rule and the acceptance section. Never edit vK.
3. Show the human `diff -u prompts/NN-slug.vK.md prompts/NN-slug.v(K+1).md` and wait for an explicit go-ahead before using it.
4. Fill "Changed in the next version" in the vK entry.
5. Delete the rejected worktree and branch (no commits exist on it):
   ```sh
   git worktree remove --force ../oca-NN-vK && git branch -D session/NN-slug-vK
   ```
6. On go-ahead, start a fresh session with v(K+1) as in "Starting session NN".

## Parallel sessions

- Parallel groups come from PLAN.md: **11a ∥ 11b ∥ 11c** (required), and optionally **03 ∥ 04** and **07 ∥ 08**.
- Start a group only when the human asks ("start 11a, 11b and 11c"). Launch them together, each in its own worktree and branch, from the same base commit.
- Report each one as it finishes; verdicts are per session. A rejected member restarts alone from the **same** base commit, not from a newer `main`.
- When all three extensions are accepted and committed on their branches, remind the human to merge them into `main` one at a time (`git merge --no-ff session/11a-...`, then 11b, then 11c). If a merge conflicts, the human leaves it in progress and you start session 12 in the main checkout (not a new worktree), since it must see the in-progress merge. After all three merges, start session 12 once more for the integration pass if it hasn't run.
- Point the human to PLAN.md's "Expected merge points" table when reporting conflicts.

## Never

- Write or edit application code, tests, SPEC.md, CLAUDE.md or PLAN.md. You only write in `prompts/` (journal entries and new prompt versions).
- Commit, merge, push, rebase, or delete a branch that has commits.
- Edit a prompt file that has been run.
- Give a session context beyond its prompt file.
- Print or copy the API key; the worktree gets a symlink to `.env`, never a copy.
