# Session 22: Web: approve action and CSV download

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Scope → Core" 4, "CSV export"), `packages/shared/src/dto.ts`, `apps/web/src/features/review/` and `apps/api/src/routes/approve.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `CLAUDE.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

From the review page, the user approves after a confirmation and gets the CSV.

## Do

1. `apps/web/src/api/client.ts`: `approve(incidentId, body)`; map 409 `TOTALS_MISMATCH` and `INCIDENT_NOT_RESOLVED` to typed errors.
2. `apps/web/src/features/approval/ApproveButton.tsx`: disabled when the incident isn't resolved or nothing is owed. Opens a confirmation dialog summarizing: accounts included, accounts excluded, totals, "this writes a note on N accounts in gaiia".
3. On confirm: POST `{ policy, excludedAccountIds, expectedTotalsByCurrency }`, then trigger the CSV download (`Blob` + object URL, `csvFileName` from the response). Keep the response in state for session 23's result view.
4. Wire it into `ReviewPage.tsx` with minimal changes (one import, one element).
5. Tests: button disabled for ongoing incidents and when nothing is owed; the dialog shows the right counts; confirm posts the expected body and triggers a download with the right file name.

## Files you may touch

`apps/web/src/features/approval/**`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/api/client.ts`, colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: approve the resolved `[JV-POC]` incident → CSV downloads.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat(web): add approve action with csv download`.
