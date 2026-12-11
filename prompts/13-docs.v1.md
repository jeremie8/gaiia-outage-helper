# Session 13: README and prompting journal

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md`, `PLAN.md`, `prompts/README.md`, every file in `prompts/`, and `git log --oneline`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A README a reviewer can follow in five minutes, and a finished prompting journal.

## Do

1. `README.md`, sections in this order:
   - What it is (3 sentences) and a screenshot placeholder line the human replaces (`![Review screen](docs/screenshot.png)`).
   - **Quick start**: prerequisites (Node ≥ 22.13, pnpm), `pnpm install`, `cp .env.example .env` + key, `pnpm dev`. Single command once installed.
   - **Mock mode**: `pnpm dev:mock`, what the fixtures contain, how they were produced (`pnpm seed`).
   - How it works: the architecture paragraph from SPEC.md and a small ASCII diagram (web ↔ api ↔ gaiia/fixtures, core shared by both).
   - The credit policy in one table + link to SPEC.md worked examples.
   - **Scope & priorities**: core first, then E1 → E2 → E3, and why that order.
   - **What was cut and why**: from SPEC.md out-of-scope plus anything dropped during the build (check `prompts/README.md` and git log; don't invent).
   - **What I would do next**: 5–8 concrete items (e.g. real credit mutation, policy per tenant, open questions still unanswered).
   - How it was built: one paragraph on the one-prompt-per-session workflow, link to `prompts/README.md`.
   - Commands table (copy from CLAUDE.md).
2. `prompts/README.md`: fill the summary table (session, versions tried, one-shot yes/no, lesson) from the journal entries. Keep every entry; only add the table and fix inconsistencies. Write a closing "Lessons" section of 3–6 bullets drawn from the entries, not generic advice.
3. Check every command in the README actually works (`pnpm dev:mock` starts, `pnpm test` passes). Report anything that doesn't.

## Files you may touch

`README.md`, `prompts/README.md`, `docs/screenshot.png` (only if you can produce one; otherwise leave the placeholder).

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- Every relative link in `README.md` resolves to an existing file.
- `prompts/README.md` has one table row per session that was run.

Then stop. Summary, uncertainties, proposed commit message (`docs: add readme and finalize prompting journal`). No commit.
