# Session 32: Docs humans can read

Outage Credit Assistant POC. Read `AGENTS.md`, `SPEC.md`, the top of `PLAN.md` (order, tables), `prompts/README.md` (the full journal), `prompts/ORCHESTRATOR.md`, and `git log --oneline`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The repo's docs grew into walls of text: an 870-line journal and a 2,500-line plan. The human wants docs a person can read in a few minutes:
- a short, scannable **README**;
- a **journal summary** that tells the story of the build.

The detailed records stay as an archive, linked, not deleted.

Write for a reviewer who has 5 minutes:
- short sentences;
- headings and tables over paragraphs;
- no internal jargon ("seam", "fold", session numbers in prose) without a plain explanation.

Don't add packages.

## Do

1. **`README.md`: 150 lines or fewer.** Sections, in order:
   - **What it is.** Three sentences: an ISP agent reviews outage credits for a gaiia incident, adjusts who is included, edits the customer notice, and approves. Approval writes a note per account and exports a CSV for billing, because gaiia has no credit mutation.
   - **Screenshots.** Use exactly these paths; the coordinator adds the image files after you commit:
     - `![Accounts tab](docs/screenshots/accounts.png)`
     - `![Customer notices tab](docs/screenshots/notices.png)`
     - `![Approval result](docs/screenshots/approval.png)`
   - **Quick start.** Prerequisites (Node ≥ 22.13, pnpm). Then `pnpm install`, `pnpm dev:mock` (no key needed), and live mode with `.env` plus `pnpm dev`. Use code blocks only.
   - **A tour of the app.** Short bullets: incident list → accounts tab → notices tab → approve. Then re-runs and history, the default policy (top-bar ⚙, saved to `config/credit-policy.json`) and the per-incident policy.
   - **How credits are calculated.** A table of the main rules (minimum hours, rounding, billing period, cap, which plans qualify), plus one worked example. Link to `SPEC.md` for the rest.
   - **Architecture.** A small ASCII diagram (web ↔ api ↔ gaiia or fixtures; `packages/core` shared by web and api) and one line per package.
   - **What's real vs. simulated.**
     - Real: reading incidents, accounts and subscriptions from gaiia; writing notes.
     - Simulated: crediting (it's a note plus a CSV) and sending email or SMS (the text is saved in the note).
     - Mock mode: fixtures only.
   - **Cut, and what I'd do next.** Taken from `SPEC.md` out-of-scope, the journal and git log; don't invent. Include the open item: a live approval check against the sandbox is still pending.
   - **How it was built.** Two or three sentences on the one-prompt, one-session, one-commit workflow with a coordinator, with a link to `prompts/README.md`.
   - **Commands.** The table from `AGENTS.md`.
2. **Journal summary.** Move today's full journal unchanged to `prompts/JOURNAL.md` (use `git mv`, so history follows). Then write a new `prompts/README.md`, 120 lines or fewer:
   - **How we worked:** coordinator thread, sessions in worktrees, Codex vs. Claude, review, cherry-pick, the journal.
   - **The build in phases**, one short paragraph or 3–5 bullets each:
     - spec and plan;
     - core and data;
     - API and web;
     - UI redesign (Tailwind);
     - hardening;
     - extensions (runs, notices, policy editor);
     - the human-driven redesign (tabs, notices, policy dialog);
     - integration and docs.
   - **A compact table**, one row per session: session, title, result (accepted / redone / split), one-line note. Keep rows short.
   - **Lessons:** 5–8 bullets drawn from the journal's "What surprised me / lesson" lines, not generic advice.
   - Links to `prompts/JOURNAL.md` (full entries), `PLAN.md` (every prompt) and `prompts/ORCHESTRATOR.md`.
3. **`PLAN.md`.** Don't rewrite it. Add a 3–5 line note at the very top saying it's the full archive of session prompts, with a link back to the README.
4. **Fix broken links.** Any doc that linked to entries in the old `prompts/README.md` now links to `prompts/JOURNAL.md`.
5. Check that the README's commands are real `package.json` scripts.

## Files you may touch

`README.md`, `prompts/README.md`, `prompts/JOURNAL.md` (new, via `git mv`), the top of `PLAN.md`, link fixes in `AGENTS.md`, `SPEC.md`, `prompts/ORCHESTRATOR.md`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `wc -l README.md` ≤ 150; `wc -l prompts/README.md` ≤ 120.
- Every relative link in `README.md` and `prompts/README.md` resolves, except the three screenshot paths, which the coordinator adds.
- `prompts/README.md`'s table has one row per session that was run.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `docs: readable readme and journal summary`.
