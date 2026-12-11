# Session 13: Seed incident B and `--resolve`

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Seeding constraints", "Mutation inputs", "Notes"), `SPEC.md` ("Notes and idempotency", Decision 13), and `apps/api/src/gaiia/`. Then `scripts/seed/`. This writes to the gaiia sandbox.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

`pnpm seed` also creates (or finds) incident B on the seeded customers, and `pnpm seed --resolve` closes it once it can be credited.

## Do

1. Incident B, `[JV-POC] Seeded customers outage`: `startedAt` = the earliest seeded `activatedAt` minus 2h, so every seeded line is "activated mid-outage". Status `ONGOING`, with all seeded accounts impacted. Use fixed values on re-runs: read them back, never recompute them.
2. `pnpm seed --resolve`: if incident B is still ongoing and at least 4h have passed since it started, set it `RESOLVED` with `resolvedAt` = now. Otherwise print why not and change nothing. The current time is read once in the script entry and passed in.
3. Add incident B to the summary.
4. Tests: `startedAt` derivation, "already seeded?" for incident B and its impacted accounts, and the `--resolve` rule (ongoing and ≥ 4h → resolve; under 4h or already resolved → reason, no change).

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`.

## Acceptance

- `pnpm seed` run twice: the second run reports "no changes" for incidents, seeded accounts, subscriptions and impacted accounts.
- `pnpm seed --resolve` before 4h have passed prints why and changes nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (include both incident ids). Commit message: `feat(seed): seed incident b with a resolve flag`.
