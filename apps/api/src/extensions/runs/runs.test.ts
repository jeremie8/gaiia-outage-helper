import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DEFAULT_POLICY, type CreditRun } from '@oca/shared';
import Fastify from 'fastify';
import { describe, expect, it } from 'vitest';
import { createRunStore, registerRunsExtension } from './index.js';
import { createSqliteRunStore } from './sqlite-store.js';

const run: CreditRun = {
  id: 'run-1',
  incidentId: 'incident-1',
  runNumber: 1,
  approvedAt: '2025-01-02T00:00:00.000Z',
  incidentSnapshot: {
    name: 'Outage',
    startedAt: '2025-01-01T00:00:00.000Z',
    resolvedAt: '2025-01-02T00:00:00.000Z',
    impactedAccountIds: ['account-1'],
  },
  policy: DEFAULT_POLICY,
  lines: [
    {
      accountId: 'account-1',
      subscriptionId: 'subscription-1',
      creditCents: 125,
      currency: 'USD',
      explanation: 'credit',
    },
  ],
  excludedAccountIds: ['account-2'],
  totals: { USD: 125 },
};

describe('run stores', () => {
  it('round-trips runs and allocates numbers per incident', async () => {
    const store = createSqliteRunStore(':memory:');
    expect(await store.nextRunNumber('incident-1')).toBe(1);
    await store.save(run);
    const second = { ...run, id: 'run-2', runNumber: 2, lines: [] };
    await store.save(second);
    expect(await store.get(run.id)).toEqual(run);
    expect(await store.get('missing')).toBeUndefined();
    expect(await store.listForIncident(run.incidentId)).toEqual([run, second]);
    expect(await store.listForIncident('missing')).toEqual([]);
    expect(await store.nextRunNumber(run.incidentId)).toBe(3);
    expect(await store.nextRunNumber('other')).toBe(1);
    await expect(store.save(run)).rejects.toThrow();
  });

  it('rolls back the run and earlier lines when a line insert fails', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'runs-'));
    try {
      const path = join(dir, 'runs.sqlite');
      const store = createSqliteRunStore(path);
      const db = new DatabaseSync(path);
      db.exec(
        "CREATE TRIGGER fail_line BEFORE INSERT ON credit_run_lines WHEN NEW.position = 1 BEGIN SELECT RAISE(ABORT, 'failure'); END",
      );
      await expect(store.save({ ...run, lines: [run.lines[0]!, run.lines[0]!] })).rejects.toThrow();
      expect(await store.get(run.id)).toBeUndefined();
      expect(await store.nextRunNumber(run.incidentId)).toBe(1);
      expect(db.prepare('SELECT COUNT(*) AS count FROM credit_run_lines').get()?.count).toBe(0);
      db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('creates the configured SQLite store', async () => {
    const store = createRunStore({ RUNS_DB_PATH: ':memory:' });
    await store.save(run);
    expect(await store.get(run.id)).toEqual(run);
  });

  it('skips a malformed stored run while keeping valid runs', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'runs-'));
    try {
      const path = join(dir, 'runs.sqlite');
      const store = createSqliteRunStore(path);
      await store.save(run);
      const db = new DatabaseSync(path);
      db.prepare('INSERT INTO credit_runs VALUES (?, ?, ?, ?)').run('bad', run.incidentId, 2, '{');
      expect(await store.listForIncident(run.incidentId)).toEqual([run]);
      await expect(store.assertHistoryComplete?.(run.incidentId)).rejects.toThrow();
      db.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('run routes', () => {
  it('lists summaries and returns runs or 404', async () => {
    const store = createSqliteRunStore(':memory:');
    await store.save(run);
    const app = Fastify();
    await app.register(registerRunsExtension, { runStore: store });
    const list = await app.inject('/api/incidents/incident-1/runs');
    expect(list.statusCode).toBe(200);
    expect(list.json()).toEqual([
      {
        id: run.id,
        incidentId: run.incidentId,
        runNumber: 1,
        approvedAt: run.approvedAt,
        totals: run.totals,
      },
    ]);
    expect((await app.inject('/api/incidents/other/runs')).json()).toEqual([]);
    expect((await app.inject('/api/runs/run-1')).json()).toEqual(run);
    const missing = await app.inject('/api/runs/missing');
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toEqual({ error: 'RUN_NOT_FOUND' });
    await app.close();
  });
});
