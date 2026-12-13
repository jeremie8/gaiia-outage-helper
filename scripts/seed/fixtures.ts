import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';
import { incidentContextSchema } from '../../packages/shared/src/index.js';
import { createLiveDataSource } from '../../apps/api/src/datasource/live.js';
import type { GaiiaClient } from '../../apps/api/src/gaiia/client.js';
import { toIncidentSummary } from '../../apps/api/src/gaiia/mappers.js';
import {
  largestExistingIncident,
  snapshotContext,
  SYNTHETIC_INCIDENT_ID,
} from './fixtures-plan.js';

const FIXTURES_DIR = fileURLToPath(new URL('../../fixtures/', import.meta.url));

export interface FixturesSummary {
  existingIncidentId: string;
  written: string[];
  unchanged: string[];
}

async function readText(path: string): Promise<string | null> {
  try {
    return await readFile(path, 'utf8');
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return null;
    throw error;
  }
}

async function readSyntheticSummary() {
  const path = join(FIXTURES_DIR, `context-${SYNTHETIC_INCIDENT_ID}.json`);
  const text = await readText(path);
  if (text === null) throw new Error(`${path} is missing; it is hand-written, restore it from git`);
  return toIncidentSummary(incidentContextSchema.parse(JSON.parse(text)).incident);
}

export async function snapshotFixtures(
  client: GaiiaClient,
  seededIncidentIds: readonly string[],
): Promise<FixturesSummary> {
  const live = createLiveDataSource({ client });
  const incidents = await live.listIncidents();
  const existing = largestExistingIncident(incidents);
  const ids = [...seededIncidentIds, existing.id];
  const summaries = ids.map((id) => {
    const summary = incidents.find((incident) => incident.id === id);
    if (!summary) throw new Error(`Incident ${id} is not in the incident list`);
    return summary;
  });

  const files = new Map<string, unknown>();
  for (const id of ids) {
    files.set(`context-${id}.json`, snapshotContext(await live.getIncidentContext(id)));
  }
  files.set('incidents.json', [...summaries, await readSyntheticSummary()]);
  files.set('notes.json', []);

  await mkdir(FIXTURES_DIR, { recursive: true });
  const summary: FixturesSummary = { existingIncidentId: existing.id, written: [], unchanged: [] };
  for (const [name, data] of files) {
    const path = join(FIXTURES_DIR, name);
    const text = await format(JSON.stringify(data), {
      ...(await resolveConfig(path)),
      filepath: path,
    });
    if ((await readText(path)) === text) {
      summary.unchanged.push(name);
    } else {
      await writeFile(path, text);
      summary.written.push(name);
    }
  }
  return summary;
}
