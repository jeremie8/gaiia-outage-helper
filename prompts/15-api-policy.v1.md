# Session 15: App factory and ISP credit policy

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Policy values", "Where the policy lives"), `packages/shared/src/policy.ts`, and `apps/api/src/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

The API loads the ISP's credit policy at startup, refuses to start on an invalid file, and serves it.

## Do

1. `apps/api/src/app.ts`: a `buildApp({ policy })` factory (so tests inject options), used by `server.ts`. Keep `/api/health`.
2. `config/credit-policy.json`: the full default policy written out, so an ISP sees every key it can change.
3. `apps/api/src/policy/load.ts`: read the file (path overridable with `CREDIT_POLICY_FILE`), parse with `CreditPolicyOverride`, return `mergePolicy(override)`. Missing file → defaults. Invalid file → throw an error naming the file and the bad key; `server.ts` exits with it at startup.
4. `apps/api/src/routes/policy.ts`: `GET /api/policy` → the loaded policy, serialized with the shared schema.
5. Tests: loader with a missing file, a valid partial override, an invalid key; the committed `config/credit-policy.json` equals `DEFAULT_POLICY`; `GET /api/policy` via `app.inject` returns the injected policy.

## Files you may touch

`apps/api/src/app.ts`, `apps/api/src/server.ts`, `apps/api/src/routes/policy.ts`, `apps/api/src/policy/**`, `config/credit-policy.json`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock` then `curl -s localhost:3001/api/policy` returns the policy.
- Pointing `CREDIT_POLICY_FILE` at a file with an unknown key makes the API exit with a message naming the key.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): load and serve the isp credit policy`.
