import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, onTestFinished } from 'vitest';
import { incidentContextSchema } from '@oca/shared';
import { createMockDataSource } from './mock.js';
import { DataSourceError } from './types.js';

const fixturesDir = fileURLToPath(new URL('../../test/fixtures/basic/', import.meta.url));

async function tempFixtures(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), 'oca-mock-'));
  onTestFinished(() => rm(dir, { recursive: true, force: true }));
  for (const [name, content] of Object.entries(files)) {
    await writeFile(join(dir, name), content);
  }
  return dir;
}

describe('createMockDataSource', () => {
  it('lists incidents and returns a context from the fixtures', async () => {
    const dataSource = createMockDataSource(fixturesDir);

    const incidents = await dataSource.listIncidents();
    expect(incidents.map((i) => [i.id, i.impactedAccountCount])).toEqual([['incident_a', 1]]);

    const context = await dataSource.getIncidentContext('incident_a');
    expect(context.incident.impactedAccountIds).toEqual(['account_1']);
    expect(context.accounts.map((a) => a.id)).toEqual(['account_1']);
    expect(context.subscriptions[0]?.productVersion.priceCents).toBe(5799);
  });

  it('throws INCIDENT_NOT_FOUND for an incident missing from incidents.json', async () => {
    const dataSource = createMockDataSource(fixturesDir);
    const error = await dataSource.getIncidentContext('incident_nope').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DataSourceError);
    expect(error).toMatchObject({ code: 'INCIDENT_NOT_FOUND' });
  });

  it('skips malformed incidents', async () => {
    const dir = await tempFixtures({
      'incidents.json': JSON.stringify([{ id: 'incident_a', readableId: 'one' }]),
    });
    expect(await createMockDataSource(dir).listIncidents()).toEqual([]);
  });

  it('fails naming the context file when it is missing or holds another incident', async () => {
    const incidents = await readFile(join(fixturesDir, 'incidents.json'), 'utf8');
    const context = await readFile(join(fixturesDir, 'context-incident_a.json'), 'utf8');
    const missing = await tempFixtures({ 'incidents.json': incidents });
    await expect(createMockDataSource(missing).getIncidentContext('incident_a')).rejects.toThrow(
      `${join(missing, 'context-incident_a.json')}: file is missing. Run \`pnpm seed\``,
    );
    const mismatched = await tempFixtures({
      'incidents.json': incidents,
      'context-incident_a.json': context.replaceAll('incident_a', 'incident_b'),
    });
    const error = await createMockDataSource(mismatched)
      .getIncidentContext('incident_a')
      .catch((e: unknown) => e);
    expect(error).toMatchObject({ code: 'INVALID_DATA' });
    expect(String(error)).toContain('holds incident incident_b');
  });

  it('throws ACCOUNT_NOT_FOUND for an account in no incident context', async () => {
    const dataSource = createMockDataSource(fixturesDir);
    await expect(dataSource.listAccountNotes('account_nope')).rejects.toMatchObject({
      code: 'ACCOUNT_NOT_FOUND',
    });
    await expect(dataSource.createAccountNote('account_nope', '<p>x</p>')).rejects.toMatchObject({
      code: 'ACCOUNT_NOT_FOUND',
    });
  });

  it('fails with the file name when a fixture is not valid JSON', async () => {
    const dir = await tempFixtures({ 'incidents.json': '{ nope' });
    await expect(createMockDataSource(dir).listIncidents()).rejects.toThrow(
      join(dir, 'incidents.json'),
    );
  });

  it('lists a created note after the fixture notes', async () => {
    const dataSource = createMockDataSource(fixturesDir);

    const { id } = await dataSource.createAccountNote('account_1', '<p>[JV-POC] credit</p>');

    expect(await dataSource.listAccountNotes('account_1')).toEqual([
      { id: 'note_1', content: '<p>[JV-POC] existing note</p>' },
      { id, content: '<p>[JV-POC] credit</p>' },
    ]);
  });

  it('tells the user to run pnpm seed when the fixtures folder is missing', () => {
    expect(() => createMockDataSource(join(tmpdir(), 'oca-no-such-fixtures'))).toThrow(
      /oca-no-such-fixtures does not exist\. Run `pnpm seed`/,
    );
  });
});

it('returns a warning when an impacted account is absent', async () => {
  const incidents = await readFile(join(fixturesDir, 'incidents.json'), 'utf8');
  const context = incidentContextSchema.parse(
    JSON.parse(await readFile(join(fixturesDir, 'context-incident_a.json'), 'utf8')),
  );
  context.incident.impactedAccountIds.push('account_missing');
  const dir = await tempFixtures({
    'incidents.json': incidents,
    'context-incident_a.json': JSON.stringify(context),
  });
  const result = await createMockDataSource(dir).getIncidentContext('incident_a');
  expect(result.accounts.map((account) => account.id)).toEqual(['account_1']);
  expect(result.warnings).toEqual([
    {
      code: 'IMPACTED_ACCOUNT_UNREADABLE',
      message: "1 impacted account couldn't be read and was left out",
    },
  ]);
});
