# CLAUDE.md

Outage Credit Assistant: a local full-stack POC on top of the gaiia GraphQL API. Read `SPEC.md` for what to build, `PLAN.md` for the session you're in, `docs/api-notes.md` before touching the gaiia client.

## Workflow rule (every session)

- **Never run `git commit` or `git push`.** No merges, no rebases, no branch deletion.
- Work only on the files your session's prompt allows. If you must touch another file, say so in your summary.
- When done and the definition of done is green, stop and reply with: what changed, anything you were unsure about, and a proposed Conventional Commits message. The human reviews the diff and commits.

## Stack

- **pnpm workspaces**, Node ≥ 22.13 (developed on Node 26). TypeScript `strict` everywhere, ESM only.
- `apps/web` — Vite + React 18 + TypeScript. Plain CSS modules, no UI kit. TanStack Query for server state.
- `apps/api` — Fastify + TypeScript, run with `tsx` in dev, built with `tsc`.
- `packages/shared` (`@oca/shared`) — domain types and Zod schemas shared by web, api and core. API request/response DTOs live here too.
- `packages/core` (`@oca/core`) — pure domain logic: credit engine, CSV builder, note builder, later run deltas (E1) and notices (E2). Runs in the browser and in Node.
- **vitest** for all packages; `@testing-library/react` + jsdom for web.
- **GraphQL codegen** (`@graphql-codegen/cli`, `typescript` + `typescript-operations` + `typed-document-node`) from `docs/schema.graphql`. Operations live in `apps/api/src/gaiia/operations/*.graphql`; output in `apps/api/src/gaiia/generated/` is committed.
- ESLint (flat config, `typescript-eslint`) + Prettier.
- Persistence (E1 only): built-in `node:sqlite`, file `data/credit-runs.sqlite`.

## Layout

```
apps/
  api/src/
    gaiia/            client, pagination, rate-limit handling, operations, generated types, mappers
    datasource/       DataSource interface + live (gaiia) and mock (fixtures) implementations
    routes/           one file per route group
    extensions/       E1/E2/E3 server pieces, one folder each
  web/src/
    features/         one folder per feature (incidents, review, approval, runs, notices, policy-editor)
    api/              typed fetch client using @oca/shared DTOs
packages/
  shared/src/         domain.ts, policy.ts, dto.ts, index.ts
  core/src/           credits/, csv/, notes/, runs/ (E1), notices/ (E2)
config/               credit-policy.json: the ISP's policy overrides (validated at API start)
fixtures/             offline snapshot for mock mode (from the seed session)
scripts/              seed.ts; explore/ holds discovery queries
docs/                 schema.graphql, api-notes.md
prompts/              session prompts and the prompting journal
```

## Commands

| Command | What it does |
|---|---|
| `pnpm install` | install everything |
| `pnpm dev` | API on :3001 + web on :5173. Live mode if `GAIIA_API_KEY` is set, mock mode otherwise. |
| `pnpm dev:mock` | force mock mode (`DATA_SOURCE=mock`) |
| `pnpm typecheck` | `tsc --noEmit` in every package |
| `pnpm lint` | ESLint + Prettier check |
| `pnpm test` | vitest in every package |
| `pnpm build` | build all packages and apps |
| `pnpm codegen` | regenerate gaiia types from `docs/schema.graphql` |
| `pnpm seed` | idempotent sandbox seed + fixture snapshot (writes to the sandbox) |

## Conventions

- **Domain logic is pure and fully tested.** `packages/core` has no I/O, no `Date.now()`, no `Math.random()`, no env access. Time comes in as arguments. Every rule in SPEC.md's policy section and every worked example has a test.
- **Money is integer cents** with an explicit `currency`. Format only at the edge (UI, CSV, notes).
- **Time** is handled as UTC epoch milliseconds inside `core`; parse ISO strings at the boundary.
- **Validate at boundaries.** gaiia responses are mapped through typed codegen + mappers; API inputs and fixture files are parsed with Zod from `@oca/shared`. No `as` casts on external data.
- **The DataSource interface is the only way the API reads gaiia data.** Routes never call the gaiia client directly. Mock mode swaps the implementation.
- **No dead code, no TODOs.** Surface open issues in your summary instead.
- Comments only for non-obvious *why*. No section banners.
- Tests assert behaviour, not logs.
- Commit messages and PR titles follow Conventional Commits (`feat(core): add credit engine`).

## Secrets

- `GAIIA_API_KEY` lives only in `.env` (git-ignored). `.env.example` holds a placeholder.
- Never print the key, never write it to any other file, never put it in a fixture, log, test snapshot or error message. Load it with `node --env-file=.env` or `dotenv` in the API only; the web app never sees it.
- In a git worktree, `.env` is a symlink to the main checkout's `.env`. Don't replace it with a copy.

## Test data

- Everything created in the gaiia sandbox is prefixed `[JV-POC]` (incident names, account names, subscription names, note contents). Never modify or delete records without that prefix. The only exception: adding existing accounts to a `[JV-POC]` incident.
- The two pre-existing sandbox incidents are "ongoing since 2025"; don't touch them.
- Fixtures must contain no API key and no real personal data beyond what the sandbox already holds.

## Definition of done (every session)

1. `pnpm typecheck && pnpm lint && pnpm test && pnpm build` is green. (Before session 01 there is no `package.json`; session 00 is docs only.)
2. No new warnings you introduced.
3. `git status` shows only files your session was allowed to touch.
4. Before stopping, run `/simplify`, then `/code-review high --fix` on your diff against `main` (include untracked files). Re-run step 1. Repeat until the review finds nothing new. List what the reviews changed in your summary.
5. Stop with a summary, open questions, and a proposed commit message. **No `git commit`, no `git push`.**
