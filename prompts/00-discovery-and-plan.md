# Session 0: Discovery, spec and plan (no application code)

You are starting a take-home project for gaiia, an operating system for internet service providers (billing, CRM, field ops, network, incidents). The project is a small full-stack proof of concept built entirely by coding agents, one prompt per session, one commit per session. This session produces no application code. It produces the research and the documents every later session will rely on.

**Workflow rule for every session, including this one:** never run `git commit` or `git push`. When the work is done and all checks pass, stop and give me a short summary of what changed, anything you were unsure about, and a proposed commit message. I review the diff and commit myself. If I reject the result, I discard the changes and rerun an improved prompt in a fresh session.

## The feature

**Outage credit assistant.** When a network incident (outage) affects customers, an ISP usually owes them a service credit. gaiia knows which accounts were affected (`Incident.impactedAccounts`) and what each one pays (`Account.billingSubscriptions`), but nothing calculates the credits: someone does it by hand, and the public API has no mutation to apply a credit. The app will:

1. List incidents and let a user pick one.
2. For each affected account, compute the credit owed under a configurable policy, with a plain-language explanation of every number.
3. Show a review table (per-account credit, explanation, exclude toggle, totals) and let the user approve.
4. On approval: export a CSV for the billing team, and write a note on each affected account in gaiia (`createNote`) so support sees it. Re-running must not create duplicate notes.

Extensions, built after the core, in this priority order (cut from the bottom if time runs short):

- **E1. Credit runs and recalculation.** Every approval is saved as a credit run: a snapshot of the incident window, the policy used, and every line. If the incident later changes (for example `resolvedAt` moves later because the outage lasted longer), the app detects the change and computes only the difference still owed per account, never the full amount again. Previous runs stay viewable. Pick a simple local persistence (for example SQLite or a JSON file) and justify it in SPEC.md.
- **E2. Customer notices.** Draft a per-account message stating the credit and the outage it covers. Respect `Account.communicationPreferences`: skip customers who opted out and show which channel each notice would use. Drafting and previewing only; nothing is sent.
- **E3. Policy editor with live preview.** Edit the policy values in the UI and see per-account credits and totals update immediately, before approving.

Draft credit policy (defaults, configurable; write them into SPEC.md as proposals for me to review):
- No credit for outages shorter than 4 hours.
- Credit = monthly subscription price × outage duration ÷ billing period, rounded up to whole days.
- Capped at one full billing period per subscription.
- Only recurring service subscriptions are credited (not one-time fees, not equipment).
- Skip subscriptions that were suspended, cancelled or not yet active during the outage.
- Effective price: custom price if set, else discounted price, else the product version price.

## Stack constraints (non-negotiable)

TypeScript everywhere, React frontend, Node.js backend, runnable locally with a single command. Cloud hosting is out of scope.

## gaiia API facts already confirmed

- GraphQL endpoint: `https://api.gaiia.com/api/v1` (POST, JSON body with `query`). Opening it in a browser shows a playground.
- Auth header: `X-Gaiia-Api-Key`. The key is in the `GAIIA_API_KEY` environment variable (from a git-ignored `.env`). Never print it, write it to any file other than `.env`, or commit it.
- Docs: https://app.gaiia.com/docs/overview (Pagination, Rate Limits, Global IDs, Errors pages are relevant).
- Connections use `first` + `nodes` + `pageInfo`; some nested connections cap `first` at 10.
- `Incident`: `name, status, severity, startedAt, resolvedAt, estimatedResolvedAt, impactedAccounts, impactedNetworkSites`. `impactedAccounts` returns `IncidentImpactedAccount { id, account, addition }`.
- `BillingSubscription`: `status, customPrice, discountedPrice, customPercent, quantity, assignedAt, activatedAt, suspendedAt, unassignedAt, productVersion, ...`.
- `ProductVersion`: `price, currency, paymentStrategy, usageType, ...`.
- Mutations exist for `createIncident`, `updateIncident`, `addImpactedAccountsToIncident`, `createNote`. There is no mutation to apply a credit.
- The sandbox is mine to use freely. Its two existing incidents have been "ongoing" since 2025, so we need our own seeded incident.

## What to do in this session

1. **Explore the API** with small read-only queries (a throwaway script outside `src/` is fine, delete it or keep it under `scripts/explore/`):
   - Find where the billing period / recurrence lives (product, product version, subscription, account billing settings). This is the one unknown the credit formula depends on. Report exactly which field and its possible values.
   - Confirm what `paymentStrategy` and `usageType` mean in practice by looking at real values.
   - Check the input shapes of `createIncident`, `updateIncident`, `addImpactedAccountsToIncident` and `createNote`.
   - Read the Rate Limits and Pagination docs and note the limits.
2. **Save reference material** to the repo:
   - `docs/schema.graphql`: the introspected schema (SDL).
   - `docs/api-notes.md`: everything above, concise, with example queries that worked.
3. **Write `SPEC.md`**: problem, user (an ISP billing or support lead after an outage), scope, credit policy with worked examples (at least: a 2h outage, a 3-day outage, an outage longer than a billing period, a subscription activated mid-outage, a suspended subscription), out-of-scope list, and a short "how this would live inside gaiia" section.
4. **Write `CLAUDE.md`**: stack choices (propose: pnpm workspaces, `apps/web` Vite + React, `apps/api` Fastify, `packages/core` for pure domain logic, vitest, GraphQL codegen), commands, conventions, the rule that domain logic is pure and fully tested, how secrets are handled, how test data is prefixed (`[JV-POC]`), and a definition of done every session must meet: `pnpm typecheck && pnpm lint && pnpm test && pnpm build` green, then stop with a summary and a proposed commit message (no `git commit`, no `git push`; the human commits after review).
5. **Write `PLAN.md`**: the ordered list of sessions after this one. Each session must be completable in one shot, so keep each unit small and verifiable. For each: goal, files it may touch, acceptance criteria as commands, and the full prompt text ready to paste. Every session prompt must repeat the no-commit workflow rule. Include a session that writes an idempotent seed script creating a resolved `[JV-POC]` incident with realistic impacted accounts and a snapshot of fixture data for an offline mock mode.
   - The core feature comes first. Before the extensions, there must be a shared types package and stable interfaces they all build on.
   - E1, E2 and E3 must be planned as **independent sessions that run in parallel in separate git worktrees**, branching from the same commit. Design them so they touch different files (for example their own module in `packages/core`, their own API routes, their own UI components) and list the expected merge points. Add a final session that merges the three branches and resolves conflicts.
   - End with a docs session: README (single-command setup, mock mode, Scope & priorities, what was cut and why, what I would do next) and a final pass on `prompts/README.md` (summary table: session, versions tried, one-shot yes/no, lesson).
6. **Create `prompts/README.md`, the prompting journey**, with an entry for this session (prompt file, outcome, what surprised you) and a template for later entries. The template must have room for rejected attempts: which prompt version was rejected, why, and what changed in the next version.
7. **Prompt file convention.** Every prompt written into PLAN.md must also be saved as its own file: `prompts/NN-slug.v1.md`. A rejected prompt is never edited in place; the next attempt is a new file `NN-slug.v2.md`, and the old one stays. Document this convention at the top of `prompts/README.md`.
8. **Write `prompts/ORCHESTRATOR.md`**: instructions for a long-running coordinator thread that never writes application code. Its duties:
   - Start session NN in a fresh git worktree on its own branch, with the latest version of its prompt file and no other context.
   - When the session reports done, show me its summary and the diff stats, then wait for my verdict.
   - On **accept**: append the journal entry to `prompts/README.md` (prompt version, outcome, one-shot or not, notes), and remind me to commit with the proposed message and merge the branch.
   - On **reject: &lt;my reason&gt;**: append a journal entry with my reason, write `NN-slug.v(K+1).md` with the changes I asked for (show me the diff between versions before using it), delete the worktree and branch, and start a fresh session with the new version.
   - Track which sessions can run in parallel (from PLAN.md) and start them together when I ask.
   - Never commit, merge or push on its own.

## Out of scope for the whole project

Webhooks, sending real messages, applying credits inside gaiia, authentication, cloud hosting, taxes on credits. List these in SPEC.md with a one-line reason each.

## Out of scope for this session

No app scaffolding, no `package.json` for apps, no UI. Do not create data in the sandbox yet. Do not decide anything about the credit policy silently: if the data contradicts a default above, write the conflict in SPEC.md under "Open questions" instead of picking.

This prompt itself is `prompts/00-discovery-and-plan.md` and counts as v1; if it gets rerun, the convention above applies to it too.

## Done when

- The files above exist and are internally consistent.
- `.env` is git-ignored and `.env.example` exists with a placeholder.
- No commit made. Your final message gives the proposed commit message (`chore: discovery, spec and plan`), a short summary, and the open questions I need to answer before session 1.