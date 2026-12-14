import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  idSchema,
  accountSchema,
  subscriptionSchema,
  incidentContextSchema,
  incidentSummarySchema,
} from '@oca/shared';
import { z } from 'zod';
import { invalidData } from '../gaiia/mappers.js';
import { DataSourceError, type DataSource } from './types.js';

const DEFAULT_FIXTURES_DIR = fileURLToPath(new URL('../../../../fixtures/', import.meta.url));

const incidentsFileSchema = z.array(z.unknown());
const notesFileSchema = z.array(
  z.object({ accountId: idSchema, id: idSchema, content: z.string() }),
);
type MockNote = z.infer<typeof notesFileSchema>[number];

export function createMockDataSource(fixturesDir = DEFAULT_FIXTURES_DIR): DataSource {
  if (!existsSync(fixturesDir)) {
    throw new Error(
      `Mock mode needs fixtures, but ${fixturesDir} does not exist. Run \`pnpm seed\` to create them.`,
    );
  }

  const createdNotes: MockNote[] = [];
  const deletedNotes = new Set<string>();
  let nextNoteId = 1;

  // Read on every call so edits to fixture files show up without a restart.
  async function readFixture<T>(fileName: string, schema: z.ZodType<T>): Promise<T> {
    const path = join(fixturesDir, fileName);
    let json: unknown;
    try {
      json = JSON.parse(await readFile(path, 'utf8'));
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        throw invalidData(path, 'file is missing. Run `pnpm seed` to recreate the fixtures.');
      }
      throw invalidData(path, error instanceof Error ? error.message : String(error));
    }
    const result = schema.safeParse(json);
    if (!result.success) throw invalidData(path, z.prettifyError(result.error));
    return result.data;
  }

  const listIncidents: DataSource['listIncidents'] = async (options) => {
    const rows = await readFixture('incidents.json', incidentsFileSchema);
    return rows.flatMap((row) => {
      const parsed = incidentSummarySchema.safeParse(row);
      if (
        parsed.success &&
        !(parsed.data.status === 'RESOLVED' && parsed.data.resolvedAt === null) &&
        !(
          parsed.data.resolvedAt &&
          Date.parse(parsed.data.resolvedAt) < Date.parse(parsed.data.startedAt)
        )
      )
        return [parsed.data];
      if (options?.strict) throw invalidData('incidents', 'unreadable incident');
      console.warn('Skipped an unreadable incident');
      return [];
    });
  };

  async function readContext(incidentId: string) {
    const fileName = `context-${incidentId}.json`;
    const raw = await readFixture(
      fileName,
      z.object({
        incident: z.unknown(),
        accounts: z.array(z.unknown()),
        subscriptions: z.array(z.unknown()),
        fetchedAt: z.unknown(),
      }),
    );
    const invalidAccounts = new Set(
      raw.subscriptions.flatMap((item) => {
        const owner = z.object({ accountId: idSchema }).safeParse(item);
        return owner.success && !subscriptionSchema.safeParse(item).success
          ? [owner.data.accountId]
          : [];
      }),
    );
    const accounts = raw.accounts.flatMap((account) => {
      const parsed = accountSchema.safeParse(account);
      return parsed.success && !invalidAccounts.has(parsed.data.id) ? [parsed.data] : [];
    });
    const ids = new Set(accounts.map((account) => account.id));
    const subscriptions = raw.subscriptions.flatMap((item) => {
      const parsed = subscriptionSchema.safeParse(item);
      return parsed.success && ids.has(parsed.data.accountId) ? [parsed.data] : [];
    });
    const context = incidentContextSchema.parse({ ...raw, accounts, subscriptions });
    const missing = context.incident.impactedAccountIds.filter((id) => !ids.has(id)).length;
    const warnings = missing
      ? [
          {
            code: 'IMPACTED_ACCOUNT_UNREADABLE',
            message: `${missing} impacted account${missing === 1 ? " couldn't" : "s couldn't"} be read and ${missing === 1 ? 'was' : 'were'} left out`,
          },
        ]
      : [];
    if (context.incident.id !== incidentId) {
      throw invalidData(join(fixturesDir, fileName), `holds incident ${context.incident.id}`);
    }
    return { ...context, warnings };
  }

  async function assertAccountExists(accountId: string): Promise<void> {
    for (const { id } of await listIncidents()) {
      const { accounts } = await readContext(id);
      if (accounts.some((account) => account.id === accountId)) return;
    }
    throw new DataSourceError('ACCOUNT_NOT_FOUND', `account ${accountId} not found`);
  }

  return {
    listIncidents,

    async getIncidentContext(incidentId) {
      const incidents = await listIncidents();
      if (!incidents.some((incident) => incident.id === incidentId)) {
        throw new DataSourceError('INCIDENT_NOT_FOUND', `incident ${incidentId} not found`);
      }
      return readContext(incidentId);
    },

    async listAccountNotes(accountId) {
      await assertAccountExists(accountId);
      const notes = [...(await readFixture('notes.json', notesFileSchema)), ...createdNotes];
      return notes
        .filter((note) => note.accountId === accountId && !deletedNotes.has(note.id))
        .map(({ id, content }) => ({ id, content }));
    },

    async deleteAccountNote(accountId, noteId) {
      await assertAccountExists(accountId);
      deletedNotes.add(noteId);
    },

    async createAccountNote(accountId, html) {
      await assertAccountExists(accountId);
      const note = { accountId, id: `mock_note_${nextNoteId++}`, content: html };
      createdNotes.push(note);
      return { id: note.id };
    },
  };
}
