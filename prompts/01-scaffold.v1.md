# Session 01: Monorepo scaffold

You are working on the Outage Credit Assistant, a local full-stack POC on top of the gaiia GraphQL API. Read `CLAUDE.md` (stack, conventions, definition of done) and skim `SPEC.md` before starting. This session creates the empty, working skeleton every later session builds on. No domain logic yet.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

A pnpm workspace with `apps/web`, `apps/api`, `packages/shared`, `packages/core`, where `pnpm dev` starts API and web together and `pnpm typecheck && pnpm lint && pnpm test && pnpm build` is green.

## Do

1. Root: `package.json` (private, `"type": "module"`, `engines.node >= 22.13`, `packageManager` pinned to the installed pnpm), `pnpm-workspace.yaml`, `tsconfig.base.json` (strict, `noUncheckedIndexedAccess`, ESM, `moduleResolution: bundler` or `nodenext` consistently), ESLint flat config with `typescript-eslint`, Prettier config, `.gitignore` additions (`node_modules`, `dist`, `coverage`, `data/`, `*.sqlite`; keep `.env`). Root scripts: `dev`, `dev:mock`, `typecheck`, `lint`, `test`, `build` running across all packages.
2. `packages/shared` (`@oca/shared`) and `packages/core` (`@oca/core`): TypeScript libraries consumable from both Vite and Node without a build step in dev (source exports or TS project references; pick one, explain it in your summary). Each exports one trivial function with one vitest test, only so the pipeline is proven. Add `zod` to `shared`.
3. `apps/api`: Fastify + TypeScript, `tsx watch` in dev, `tsc` build. Port 3001. `GET /api/health` → `{ ok: true, dataSource: "live" | "mock" }`. Data source = `mock` if `DATA_SOURCE=mock` or `GAIIA_API_KEY` is unset, else `live`. Load `.env` with `node --env-file-if-exists=.env` or `dotenv`; never log the key. One vitest test using `app.inject`.
4. `apps/web`: Vite + React 18 + TypeScript, port 5173, dev proxy `/api` → `http://localhost:3001`. TanStack Query installed. One page showing the app name and the health result (`live`/`mock`). One test with `@testing-library/react` + jsdom.
5. `pnpm dev` runs API and web together (e.g. `concurrently` or `pnpm -r --parallel`). `pnpm dev:mock` sets `DATA_SOURCE=mock`.
6. GraphQL codegen wiring in `apps/api`: `codegen.ts` reading `../../docs/schema.graphql`, documents `src/gaiia/operations/**/*.graphql`, output `src/gaiia/generated/`. Add one tiny operation (`query Ping { incidents(first: 1) { nodes { id } } }`) so codegen produces output. Root script `pnpm codegen`. Commit-ready generated output.
7. Update the Commands table in `CLAUDE.md` only if a command differs from what it says.

## Files you may touch

Root config files, `apps/**`, `packages/**`, `CLAUDE.md` (commands table only), `.gitignore`, `pnpm-lock.yaml`. Do not touch `SPEC.md`, `PLAN.md`, `docs/`, `prompts/`, `scripts/explore/`.

## Acceptance

- `pnpm install && pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev` serves http://localhost:5173 showing the data source; `curl localhost:3001/api/health` returns JSON.
- `pnpm codegen` regenerates with no diff.

Then stop. Summary, uncertainties, proposed commit message (`chore: scaffold pnpm monorepo with web, api, core and shared`). No commit.
