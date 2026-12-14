# Session 34: Reset test data from the UI

Outage Credit Assistant POC. Read `AGENTS.md` (especially "Test data" and "Secrets"), `docs/api-notes.md` ("Notes"), `scripts/seed/reset-notes.ts`, `scripts/seed/reset-notes-plan.ts`, `apps/api/src/datasource/`, `apps/api/src/extensions/runs/`, `apps/api/src/extensions/policy/store.ts`, `apps/api/src/app.ts`, `apps/web/src/App.tsx` and `apps/web/src/api/client.ts`.

**Workflow rule:** follow "Workflow rule" and "Definition of done" in `AGENTS.md`: one commit, made by you on your branch after the review loop. Never push or merge.

## Goal

Testing approvals again today takes three manual steps: stop the server, run `pnpm seed --reset-notes`, delete `data/credit-runs.sqlite`. Doing only one of them leaves the app confused:
- If only the notes are reset, local runs still say "Already credited".
- If only the database is deleted, run numbers restart at R1 and the old R1 notes count as "already existed".

Add a **Reset test data** button that does both, safely, while the app runs.

Don't add packages. You have no network: test live behaviour with a fake `DataSource`, never against the sandbox.

## Do

1. **One note-matching rule.** Move `selectApprovalNotes` and `noteRef` from `scripts/seed/reset-notes-plan.ts` into `packages/core/src/notes/`, next to the note builder, and export them. A note is an app approval note only if it contains both `[JV-POC] Outage credit approved` and `Ref: OC-`. `scripts/seed/reset-notes.ts` imports them from `@oca/core`; the script keeps its behaviour and flags.
2. **DataSource: delete a note.** Add `deleteAccountNote(accountId, noteId)` to the `DataSource` interface.
   - **Live:** uses the existing `delete-note.graphql` operation. Treat `NOTE_ALREADY_DELETED` and `NOTE_NOT_FOUND` as success. Any other `errors` entry, or no `note` returned, throws.
   - **Mock:** removes the note from its in-memory notes.
   - Parse the response like the other live calls; no casts.
3. **Stores can be cleared.**
   - `RunStore` gains `clear(): Promise<number>`, which deletes every run and returns how many were removed. The null store returns 0.
   - The policy store gains a way to delete every incident override. It leaves the default policy and `config/credit-policy.json` untouched.
4. **`POST /api/test-data/reset`** (new route file):
   - **Notes:** list incidents with the DataSource and keep only those whose name starts with `[JV-POC]`. Never touch any other incident, including the two pre-existing sandbox incidents. For each impacted account (dedupe accounts shared by several incidents), list its notes, keep only app approval notes (step 1) and delete them.
   - **Failures:** one failed deletion doesn't stop the others. If any deletion failed, **don't clear local data**, so notes and runs stay in sync. Respond 502 `{ error: 'RESET_INCOMPLETE', deletedNotes, failedNotes }`.
   - **Success:** clear runs and incident policy overrides, then respond 200 `{ deletedNotes, clearedRuns }`. Add the response schema to `packages/shared/src/dto.ts`.
   - Log counts only: no note content, no account names.
   - Ongoing incidents are included: an approval can't happen on them, but older notes may exist.
5. **Web: top-bar button.** "Reset test data", a secondary button next to ⚙ in `App.tsx`.
   - It opens a confirm dialog that matches the existing dialogs (click outside or Esc cancels). The dialog says what will happen, depending on the data source:
     - **Live:** "Deletes this app's approval notes on [JV-POC] incidents in gaiia, clears run history and per-incident policies. The default policy is kept."
     - **Mock:** "Clears run history and per-incident policies. The default policy is kept."
   - **While running:** the confirm button shows a pending state and can't be clicked twice.
   - **Success:** a short confirmation ("Deleted 12 notes · cleared 3 runs"), and every React Query cache is invalidated so the open page shows fresh data.
   - **Failure:** explain that nothing local was cleared and that it's safe to try again.
6. **Tests:**
   - **Note matching:** both markers are required.
   - **Route, with fake DataSource and stores:**
     - only `[JV-POC]` incidents and matching notes are deleted;
     - a shared account is processed once;
     - a partial failure returns 502 and clears nothing;
     - success clears runs and overrides but not the default policy;
     - mock mode works end to end.
   - **Live `deleteAccountNote`:** the already-deleted and not-found codes count as success, and other codes throw.
   - **Web:** cancel does nothing; confirm calls the route, shows the counts and refreshes queries; the error state shows the retry message.

## Files you may touch

`packages/core/src/notes/**`, `packages/core/src/index.ts`, `packages/shared/src/dto.ts`, `apps/api/src/datasource/**`, `apps/api/src/extensions/{runs,policy}/**`, `apps/api/src/routes/**` (new file), `apps/api/src/app.ts`, `apps/api/src/gaiia/operations/**` and `generated/**` (only if `delete-note` needs changes), `scripts/seed/reset-notes*.ts`, `apps/api/test/**`, `apps/web/src/App.tsx`, `apps/web/src/api/client.ts`, `apps/web/src/features/test-data/**` (new), `apps/web/src/ui/**`, `README.md` (one line in the tour), colocated tests.

## Acceptance

- `pnpm typecheck && pnpm lint && pnpm test && pnpm build` exits 0.
- `config/credit-policy.json` is unchanged after the tests.

Then stop with `git show --stat HEAD`, what the reviews changed, and uncertainties. Commit message: `feat: reset test data from the ui`.
