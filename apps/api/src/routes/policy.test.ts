import { DatabaseSync } from 'node:sqlite';
import { rename } from 'node:fs/promises';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_POLICY } from '@oca/shared';
import { expect, it, vi } from 'vitest';
import { buildApp } from '../app.js';
import { createMockDataSource } from '../datasource/mock.js';
import { createPolicyStore } from '../extensions/policy/store.js';
import { createNullRunStore } from '../extensions/runs/store.js';

vi.mock('node:fs/promises', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:fs/promises')>()),
  rename: vi.fn((await importOriginal<typeof import('node:fs/promises')>()).rename),
}));

it('persists the default and preserves incident overrides', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'policy-'));
  const dbPath = join(dir, 'runs.sqlite');
  const policyPath = join(dir, 'policy.json');
  writeFileSync(policyPath, JSON.stringify(DEFAULT_POLICY));
  const store = createPolicyStore(dbPath, DEFAULT_POLICY, () => {});
  const db = new DatabaseSync(dbPath);
  db.prepare('INSERT INTO policy_settings VALUES (?, ?)').run('global', '{');
  const app = await buildApp({
    dataSource: createMockDataSource(),
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore: createNullRunStore(),
    policyStore: store,
    policyPath,
  });
  try {
    const updated = { ...DEFAULT_POLICY, minimumOutageHours: 5 };
    const incident = { ...DEFAULT_POLICY, minimumOutageHours: 6 };
    const url = '/api/incidents/test/policy';
    expect((await app.inject(url)).json()).toEqual({ policy: DEFAULT_POLICY, source: 'default' });
    expect(
      (await app.inject({ method: 'PUT', url: '/api/policy', payload: updated })).json(),
    ).toEqual({ policy: updated, source: 'default' });
    expect(readFileSync(policyPath, 'utf8')).toBe(`${JSON.stringify(updated, null, 2)}\n`);
    expect((await app.inject('/api/policy')).json()).toEqual(updated);
    expect((await app.inject({ method: 'PUT', url: '/api/policy', payload: {} })).statusCode).toBe(
      400,
    );
    expect(readFileSync(policyPath, 'utf8')).toBe(`${JSON.stringify(updated, null, 2)}\n`);
    await app.inject({ method: 'PUT', url, payload: incident });
    expect((await app.inject(url)).json()).toEqual({ policy: incident, source: 'incident' });
    expect((await app.inject({ method: 'DELETE', url })).json()).toEqual({
      policy: updated,
      source: 'default',
    });
    expect((await app.inject({ method: 'DELETE', url: '/api/policy' })).statusCode).toBe(404);
  } finally {
    db.close();
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

it('keeps the previous policy when the file write fails', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'policy-'));
  const policyPath = join(dir, 'policy.json');
  const original = JSON.stringify(DEFAULT_POLICY);
  writeFileSync(policyPath, original);
  vi.mocked(rename).mockRejectedValueOnce(new Error('write failed'));
  const app = await buildApp({
    dataSource: createMockDataSource(),
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore: createNullRunStore(),
    policyStore: createPolicyStore(':memory:', DEFAULT_POLICY, () => {}),
    policyPath,
  });
  try {
    const response = await app.inject({
      method: 'PUT',
      url: '/api/policy',
      payload: { ...DEFAULT_POLICY, minimumOutageHours: 7 },
    });
    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ error: 'POLICY_WRITE_FAILED' });
    expect((await app.inject('/api/policy')).json()).toEqual(DEFAULT_POLICY);
    expect(readFileSync(policyPath, 'utf8')).toBe(original);
  } finally {
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
