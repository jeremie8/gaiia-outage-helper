# Session 09: Web — approval flow

Outage Credit Assistant POC. Read `CLAUDE.md`, `SPEC.md` ("Scope → Core" 4, "Notes and idempotency", "CSV export"), `packages/shared/src/dto.ts`, `apps/web/src/features/review/`, and `apps/api/src/routes/approve.ts`.

**Workflow rule:** never run `git commit` or `git push` (no merges, no rebases either). When the work is done and all checks pass, stop and give a short summary of what changed, anything you were unsure about, and a proposed commit message. The human reviews the diff and commits.

## Goal

From the review page, the user approves, downloads the CSV and sees which notes were created, already existed or failed. The core feature is complete after this session.

## Do

1. `apps/web/src/api/client.ts`: `approve(incidentId, body)`; map 409 `TOTALS_MISMATCH` and `INCIDENT_NOT_RESOLVED` to typed errors.
2. `apps/web/src/features/approval/`:
   - `ApproveButton.tsx`: disabled when the incident isn't resolved or nothing is owed. Opens a confirmation dialog summarizing: accounts included, accounts excluded, totals, "this writes a note on N accounts in gaiia".
   - On confirm: POST `{ policy, excludedAccountIds, expectedTotalsByCurrency }`, then trigger the CSV download (`Blob` + object URL, `csvFileName` from the response).
   - `ApprovalResult.tsx`: per-account note status list (created / already existed / failed + message), a "Download CSV again" button, and a "Retry failed notes" action that simply re-approves (idempotency makes it safe; say so in the UI).
   - On `TOTALS_MISMATCH`: show "the incident or account data changed since you loaded it", with a reload button that refetches context with `?fresh=1`.
3. Wire it into `ReviewPage.tsx` with minimal changes (one import, one element).
4. Tests: approve happy path triggers download with the right file name and shows statuses; second approval shows all "already existed"; mismatch shows the reload prompt; button disabled for ongoing incidents.

## Files you may touch

`apps/web/src/features/approval/**`, `apps/web/src/features/review/ReviewPage.tsx`, `apps/web/src/api/client.ts`, `apps/web/test/**`.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `pnpm dev:mock`: approve the `[JV-POC]` incident → CSV downloads; approve again → every account "already existed".

Then stop. Summary, uncertainties, proposed commit message (`feat(web): add approval flow with csv download and note results`). No commit.
