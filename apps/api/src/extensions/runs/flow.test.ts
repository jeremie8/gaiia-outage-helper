import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { applyPriorRuns, computeCredits } from '@oca/core';
import { DEFAULT_POLICY, approveResponseSchema } from '@oca/shared';
import { expect, it } from 'vitest';
import { buildApp } from '../../app.js';
import { createMockDataSource } from '../../datasource/mock.js';
import { createSqliteRunStore } from './sqlite-store.js';

it('approves only the additional credit after the incident window changes', async () => {
  const mock = createMockDataSource();
  const incident = (await mock.listIncidents()).find((item) => item.status === 'RESOLVED');
  if (!incident) throw new Error('No resolved fixture');
  const context = await mock.getIncidentContext(incident.id);
  const notes: string[] = [];
  const store = createSqliteRunStore(':memory:');
  const app = await buildApp({
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore: store,
    dataSource: {
      ...mock,
      getIncidentContext: () => Promise.resolve(context),
      listAccountNotes: () => Promise.resolve([]),
      createAccountNote: (_id, html) => {
        notes.push(html);
        return Promise.resolve({ id: 'note' });
      },
    },
  });
  const url = `/api/incidents/${incident.id}/approve`;
  const approve = (totals: ReturnType<typeof computeCredits>['totalsByCurrency']) =>
    app.inject({
      method: 'POST',
      url,
      payload: { policy: DEFAULT_POLICY, excludedAccountIds: [], expectedTotalsByCurrency: totals },
    });
  const first = computeCredits(context, DEFAULT_POLICY, Date.now());
  expect((await approve(first.totalsByCurrency)).statusCode).toBe(200);
  const prior = await store.listForIncident(incident.id);
  context.incident.resolvedAt = new Date(
    Date.parse(context.incident.resolvedAt!) + 86400000,
  ).toISOString();
  const delta = applyPriorRuns(computeCredits(context, DEFAULT_POLICY, Date.now()), prior);
  const count = notes.length;
  const second = await approve(delta.totalsByCurrency);
  expect(second.statusCode).toBe(200);
  expect(approveResponseSchema.parse(second.json()).runRef).toContain('-R2');
  expect(notes.length).toBeGreaterThan(count);
  expect(
    notes.slice(count).every((note) => note.includes('-R2') && note.includes('Already credited')),
  ).toBe(true);
  expect((await store.listForIncident(incident.id))[1]?.totals).toEqual(delta.totalsByCurrency);
  await app.close();
});

it('rejects approval without writing notes when history is corrupt', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'run-flow-'));
  try {
    const path = join(dir, 'runs.sqlite');
    const store = createSqliteRunStore(path);
    const mock = createMockDataSource();
    const incident = (await mock.listIncidents()).find((item) => item.status === 'RESOLVED');
    if (!incident) throw new Error('No resolved fixture');
    const context = await mock.getIncidentContext(incident.id);
    const db = new DatabaseSync(path);
    db.prepare('INSERT INTO credit_runs VALUES (?, ?, ?, ?)').run('bad', incident.id, 1, '{');
    const notes: string[] = [];
    const app = await buildApp({
      dataSourceKind: 'mock',
      policy: DEFAULT_POLICY,
      runStore: store,
      dataSource: {
        ...mock,
        createAccountNote: (_id, html) => {
          notes.push(html);
          return Promise.resolve({ id: 'note' });
        },
      },
    });
    const response = await app.inject({
      method: 'POST',
      url: `/api/incidents/${incident.id}/approve`,
      payload: {
        policy: DEFAULT_POLICY,
        excludedAccountIds: [],
        expectedTotalsByCurrency: computeCredits(context, DEFAULT_POLICY, Date.now())
          .totalsByCurrency,
      },
    });
    expect(response.statusCode).toBeGreaterThanOrEqual(400);
    expect(notes).toEqual([]);
    await app.close();
    db.close();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
