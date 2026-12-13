# Session 23k: Small dev-experience fixes

Outage Credit Assistant POC. Read `AGENTS.md`, the root and `apps/web` `package.json` and `tsconfig*.json` files, `apps/web/src/main.tsx`, `apps/web/src/features/incidents/` and `docs/api-notes.md`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Leftovers from session 01 and from the seed sessions, each small.

Don't add packages.

## Do

1. **Web builds alone on a clean clone.** `pnpm --filter @oca/web build` must work without building `@oca/shared` and `@oca/core` first (for example: point the web build at their sources through the existing `development` export condition or TypeScript project references, whichever the repo already uses for the API). Prove it by deleting `packages/*/dist` and running the filtered build.
2. **"API unreachable" shows fast.** The TanStack Query client retries at most once, with a short delay, so the unreachable state appears in about a second instead of seven.
3. **Ongoing incidents refresh.** The incident list refetches every 60 seconds while any listed incident is ongoing, so durations tick.
4. **`docs/api-notes.md`** gains the seeding facts learned in sessions 11–14: US addresses need `county`; new accounts need the `Facilities Location` custom field; new accounts start with the billing cycle disabled, so their subscriptions can only be `PENDING`; and the `languagePreference` hand-patch in `docs/schema.graphql` (introspection hides it; a schema refresh loses it).
5. Tests: the query client's retry setting; the list sets a refetch interval only when an incident is ongoing.

## Files you may touch

`apps/web/package.json` (scripts only), `apps/web/tsconfig*.json`, `apps/web/vite.config.ts`, `apps/web/src/main.tsx`, `apps/web/src/features/incidents/**`, `docs/api-notes.md`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `rm -rf packages/*/dist && pnpm --filter @oca/web build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `chore(web): build alone, fail fast and refresh ongoing incidents`.
