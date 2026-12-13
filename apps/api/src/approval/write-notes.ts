import { GaiiaError } from '../gaiia/client.js';
import { DataSourceError } from '../datasource/types.js';
import type { DataSource } from '../datasource/types.js';

export interface NoteToWrite {
  accountId: string;
  html: string;
}

export interface NoteWriteResult {
  accountId: string;
  status: 'created' | 'already-existed' | 'failed';
  message?: string;
}

export async function writeNotes(
  dataSource: DataSource,
  runRef: string,
  notes: NoteToWrite[],
): Promise<NoteWriteResult[]> {
  const results = new Array<NoteWriteResult>(notes.length);
  let next = 0;

  async function worker(): Promise<void> {
    while (next < notes.length) {
      const index = next++;
      const note = notes[index]!;
      try {
        const existing = await dataSource.listAccountNotes(note.accountId);
        if (existing.some(({ content }) => content.includes(`Ref: ${runRef}`))) {
          results[index] = { accountId: note.accountId, status: 'already-existed' };
        } else {
          await dataSource.createAccountNote(note.accountId, note.html);
          results[index] = { accountId: note.accountId, status: 'created' };
        }
      } catch (error) {
        results[index] = {
          accountId: note.accountId,
          status: 'failed',
          message:
            (error instanceof GaiiaError || error instanceof DataSourceError) &&
            error.code === 'ACCOUNT_NOT_FOUND'
              ? 'Account not found'
              : error instanceof GaiiaError && error.code === 'RATE_LIMITED'
                ? 'Rate limited, retry later'
                : 'Could not write account note',
        };
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(4, notes.length) }, () => worker()));
  return results;
}
