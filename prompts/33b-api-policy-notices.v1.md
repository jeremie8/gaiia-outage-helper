# Session 33b: Saved policies and notices on approve (API)

Outage Credit Assistant POC. Read `AGENTS.md`, `packages/shared/src/{dto,policy}.ts` (session 33a added `policySettingsSchema` and `notices` on approve), `apps/api/src/app.ts`, `apps/api/src/routes/{policy,approve}.ts`, `apps/api/src/extensions/runs/`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

1. The credit policy becomes a saved setting:
   - a **global** default that applies to every incident;
   - an optional **override per incident**.

   `config/credit-policy.json` stays the starting default ("ISP policy").
2. Approve accepts the agent's final notice texts and writes them into each account's note.

Don't add packages. Session 33c (web) runs in parallel and owns `apps/web`; stay out of it.

## Do

1. **Policy store.** In the same SQLite file as the runs (`data/credit-runs.sqlite`, `RUNS_DB_PATH`), add a `policy_settings` table. It has one row per scope: `global` or an incident id, holding the policy JSON.
   - Stored JSON is parsed with `creditPolicySchema` on read.
   - An invalid stored row is ignored with a server log line. It falls back to the next level and never fails the request.
2. **Routes** (all bodies and params Zod-validated):
   - `GET /api/policy` → `{ policy, source }`. Source is `global` when saved, else `config`.
   - `PUT /api/policy` saves the global policy.
   - `DELETE /api/policy` resets it to config.
   - `GET /api/incidents/:id/policy` → `{ policy, source }`. Source is `incident`, then `global`, then `config`, in that order.
   - `PUT` and `DELETE /api/incidents/:id/policy` save and clear the override.
   - Keep `GET /api/policy`'s response shape-compatible for the current web: if the web reads `CreditPolicy` directly today, keep that working until 33e switches it. Simplest: add the new shape under `/api/policy/settings`, and say which you chose.
3. **Approve.**
   - "Policy edited" in notes and CSV now means the request's policy differs from the incident's *effective saved* policy, not from config.
   - Each `notices` entry for an included, credited account goes into that account's note through `buildNoteHtml(..., notice)`.
   - The note result carries `notice: 'email' | 'sms' | 'none'`.
   - Ignore notices for accounts that are excluded or have nothing payable.
   - A notice with a `skipped` channel means `none`.
   - Approve without `notices` behaves as before.
4. **Tests** via `app.inject`:
   - policy fallback order;
   - save and reset for both scopes;
   - invalid stored JSON falls back;
   - bad PUT body → 400;
   - approve writes the email text into the note and reports `notice: 'email'`;
   - approve ignores a notice for an excluded account;
   - approve without notices works unchanged.

## Files you may touch

`apps/api/src/**` (not `gaiia/generated/`), `apps/api/test/**`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(api): save credit policies and record notices on approve`.
