# Session 33k: The default policy is the config file

Outage Credit Assistant POC. Read `AGENTS.md`, `apps/api/src/policy/load.ts`, `apps/api/src/extensions/policy/store.ts`, `apps/api/src/routes/{policy,approve}.ts`, `apps/api/src/app.ts`, `packages/shared/src/policy.ts`, `apps/web/src/features/policy-editor/`, `apps/web/src/api/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Today there are three policy layers:
1. the incident override (DB);
2. a saved global default (DB row `global`);
3. `config/credit-policy.json`, labelled "ISP policy", which the UI can't edit.

The top-bar dialog's "Reset to ISP policy" goes back to layer 3. The human found that confusing: the top-bar setting *is* the ISP's default, so there should be no hidden baseline and no reset.

New model, two layers:
1. **Default policy** = `config/credit-policy.json`. The top-bar dialog reads and **writes this file**.
2. **Incident policy** = the DB override per incident, as today ("Remove custom policy" still clears it).

Don't add packages.

## Do

1. **API.**
   - `PUT /api/policy` validates the body with `creditPolicySchema`, then writes the config file atomically: write a temp file in the same folder, then rename over the original. Use 2-space JSON and a trailing newline. It then updates the in-memory policy, so the next request uses it without a restart.
   - A failed write returns 500 with a safe error code and leaves the old file and the in-memory policy unchanged.
   - Remove `DELETE /api/policy` and the `global` scope from the policy store. If an old `global` row is present, ignore it; it must not fail.
2. **Config path is injectable.**
   - `buildApp` (or the policy loader) takes the config path as an option, defaulting to `config/credit-policy.json`.
   - **Tests must write to a temp copy, never to the real file.** After the test run, `git status` must show `config/credit-policy.json` unchanged.
3. **Shared.**
   - `policySettingsSchema.source` becomes `'default' | 'incident'`.
   - Remove the `config`/`global` values and update every user.
4. **Approve.** "Policy edited" now means the request's policy differs from the incident's effective policy: its override if it has one, otherwise the current default.
5. **Web.**
   - The top-bar dialog is titled "Default credit policy". Its scope line reads "Applies to every incident without its own policy."
   - Its footer has only Save and Cancel; remove "Reset to ISP policy".
   - The incident dialog is unchanged apart from wording that mentioned the ISP policy or "global".
6. **Tests:**
   - PUT writes the temp config file and the next GET returns it;
   - an invalid body → 400, and the file is untouched;
   - a failed write leaves the old policy in effect;
   - an incident override still wins over the default;
   - an old `global` row is ignored;
   - the web global dialog has no reset button.

## Files you may touch

`apps/api/src/**` (not `gaiia/generated/`), `apps/api/test/**`, `packages/shared/src/policy.ts` and its tests, `apps/web/src/features/policy-editor/**`, `apps/web/src/api/**`, `docs/` or `SPEC.md` lines that describe the policy layers, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `git status --short config/` is empty after the full test run.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(policy): save the default policy to the config file`.
