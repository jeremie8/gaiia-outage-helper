import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  idSchema,
  incidentContextSchema,
  incidentSummarySchema,
  type IncidentContext,
} from '@oca/shared';
import { z } from 'zod';
import { invalidData } from '../gaiia/mappers.js';
import { DataSourceError, type DataSource } from './types.js';

const DEFAULT_FIXTURES_DIR = fileURLToPath(new URL('../../../../fixtures/', import.meta.url));

const incidentsFileSchema = z.array(incidentSummarySchema);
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

  const listIncidents = () => readFixture('incidents.json', incidentsFileSchema);

  async function readContext(incidentId: string): Promise<IncidentContext> {
    const fileName = `context-${incidentId}.json`;
    const context = await readFixture(fileName, incidentContextSchema);
    if (context.incident.id !== incidentId) {
      throw invalidData(join(fixturesDir, fileName), `holds incident ${context.incident.id}`);
    }
    return context;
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
        .filter((note) => note.accountId === accountId)
        .map(({ id, content }) => ({ id, content }));
    },

    async createAccountNote(accountId, html) {
      await assertAccountExists(accountId);
      const note = { accountId, id: `mock_note_${createdNotes.length + 1}`, content: html };
      createdNotes.push(note);
      return { id: note.id };
    },
  };
}
