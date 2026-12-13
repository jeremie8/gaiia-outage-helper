import type { GaiiaClient } from '../../apps/api/src/gaiia/client.js';
import {
  AccountNotesDocument,
  CreateNoteDocument,
  DeleteNoteDocument,
} from '../../apps/api/src/gaiia/generated/graphql.js';
import { throwOnErrors } from './incident-a.js';
import { SEED_PREFIX } from './select-accounts.js';

const COMMENT = '<!-- jv-poc-seed-check -->';
const CONTENT = `<div>${SEED_PREFIX} seed check</div>${COMMENT}`;

export interface NoteCheckResult {
  commentKept: boolean;
  stored: string;
}

async function readStoredContent(client: GaiiaClient, accountId: string, noteId: string) {
  const { account } = await client.requestUncheckedForSeed(AccountNotesDocument, {
    id: accountId,
    first: 50,
  });
  const stored = account?.notes.nodes.find((note) => note.id === noteId)?.content;
  if (stored === undefined) throw new Error(`Note ${noteId} not found on account ${accountId}`);
  return stored;
}

export async function checkNoteHtml(
  client: GaiiaClient,
  accountId: string,
): Promise<NoteCheckResult> {
  const { createNote } = await client.requestUncheckedForSeed(CreateNoteDocument, {
    input: { linkedEntityId: accountId, linkedEntityType: 'ACCOUNT', content: CONTENT },
  });
  if (!createNote.note) throw new Error('createNote returned no note');
  const noteId = createNote.note.id;
  const read = await readStoredContent(client, accountId, noteId).then(
    (stored) => ({ stored }),
    (error: unknown) => ({ error }),
  );
  const { deleteNote } = await client.requestUncheckedForSeed(DeleteNoteDocument, { noteId });
  if ('error' in read) throw read.error;
  throwOnErrors(`deleteNote ${noteId}`, deleteNote.errors);
  return { commentKept: read.stored.includes(COMMENT), stored: read.stored };
}
