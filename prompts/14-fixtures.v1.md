# Session 14: Offline fixtures and note storage check

Outage Credit Assistant POC. Read `CLAUDE.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Seeding constraints", "Mutation inputs", "Notes"), `SPEC.md` ("Notes and idempotency", Decision 13), and `apps/api/src/gaiia/`. Then `scripts/seed/` and `apps/api/src/datasource/mock.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

After seeding, `pnpm seed` snapshots fixture data for mock mode, and the app runs offline on it. The seed also checks how gaiia stores note HTML.

## Do

1. Verify note HTML storage: create **one** note on the first selected account of incident A containing `[JV-POC] seed check` with an HTML comment, read it back, report whether the comment survived, then delete that note. Add the note operations you need and re-run codegen. Write the finding into `docs/api-notes.md` under "Notes".
2. Fixture snapshot: write `fixtures/incidents.json`, `fixtures/context-<incidentId>.json` for both `[JV-POC]` incidents and the larger existing sandbox incident, and `fixtures/notes.json` (empty array), in exactly the format `apps/api/src/datasource/mock.ts` validates. Personal data: keep sandbox names; replace emails with `customer<N>@example.com` and phones with `+1555000<NNNN>`. No API key anywhere.
3. Synthetic edge-case fixture (Decision 13: covers what the sandbox can't express, mainly timings relative to a past outage): `fixtures/context-synthetic-edge-cases.json` plus its entry in `incidents.json` (incident id `synthetic-edge-cases`), with an incident name ending in `(synthetic)`, covering SPEC worked examples 1–13 (custom price, quantity 2, `customPercent` set, mid-outage activation, activation under 4h before resolution, mid-outage suspension, null billing period). The snapshot step keeps this file and its `incidents.json` entry.
4. Tests: the email/phone scrubbing; the mock data source loads every committed fixture without error.

## Files you may touch

`scripts/seed.ts`, `scripts/seed/**`, `fixtures/**`, `apps/api/src/gaiia/operations/**`, `apps/api/src/gaiia/generated/**`, `apps/api/test/**`, `docs/api-notes.md` ("Notes" section only).

## Acceptance

- `pnpm seed` run twice: the second run reports "no changes" for incidents, seeded accounts, subscriptions and impacted accounts, and rewrites identical fixtures.
- `DATA_SOURCE=mock pnpm --filter @oca/api test` passes with the real fixtures.
- `grep -r "$GAIIA_API_KEY" fixtures scripts apps` (run in your shell with the env loaded) finds nothing.
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties (include the note HTML finding). Commit message: `feat(seed): snapshot offline fixtures for mock mode`.
