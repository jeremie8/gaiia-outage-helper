import type { GaiiaClient } from '../../apps/api/src/gaiia/client.js';
import {
  AccountNotesDocument,
  DeleteNoteDocument,
  IncidentWithImpactedAccountsDocument,
} from '../../apps/api/src/gaiia/generated/graphql.js';
import { MAX_PAGE_SIZE, paginate } from '../../apps/api/src/gaiia/paginate.js';
import { findIncidents, INCIDENT_A, type SeedLogger } from './incident-a.js';
import { INCIDENT_B_NAME } from './incident-b.js';
import { findIncidentByName } from './incident-plan.js';
import { noteRef, selectApprovalNotes } from '../../packages/core/src/index.js';

export async function resetNotes(client: GaiiaClient, log: SeedLogger): Promise<boolean> {
  const accounts = new Map<string, number>();
  for (const name of [INCIDENT_A.name, INCIDENT_B_NAME]) {
    const incident = findIncidentByName(name, await findIncidents(client, name));
    if (!incident) continue;
    const rows = await paginate(
      async ({ first, after }) =>
        (
          await client.requestUncheckedForSeed(IncidentWithImpactedAccountsDocument, {
            id: incident.id,
            first,
            after,
          })
        ).incident.impactedAccounts,
      { maxPageSize: MAX_PAGE_SIZE.default },
    );
    for (const { account } of rows) accounts.set(account.id, account.readableId);
  }
  let deleted = 0;
  let failed = false;
  for (const [id, readableId] of accounts) {
    const notes = await paginate(
      async ({ first, after }) => {
        const { account } = await client.requestUncheckedForSeed(AccountNotesDocument, {
          id,
          first,
          after,
        });
        if (!account) throw new Error(`Account ${id} not found`);
        return account.notes;
      },
      { maxPageSize: MAX_PAGE_SIZE.default, pageSize: 50 },
    );
    for (const note of selectApprovalNotes(notes)) {
      const ref = noteRef(note.content);
      try {
        const { deleteNote } = await client.requestUncheckedForSeed(DeleteNoteDocument, {
          noteId: note.id,
        });
        if (deleteNote.errors?.length) {
          throw new Error(
            deleteNote.errors.map((error) => `${error.code}: ${error.message}`).join('; '),
          );
        }
        if (!deleteNote.note) throw new Error('deleteNote returned no note');
        deleted++;
        log(`Deleted note for account #${readableId}: ${ref}`);
      } catch (error) {
        failed = true;
        log(
          `Failed to delete note for account #${readableId}: ${ref}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
  }
  log(`Deleted ${deleted} notes.`);
  return !failed;
}
