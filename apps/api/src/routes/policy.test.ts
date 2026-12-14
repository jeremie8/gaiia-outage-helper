import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULT_POLICY } from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { buildApp } from '../app.js';
import { createMockDataSource } from '../datasource/mock.js';
import { createPolicyStore } from '../extensions/policy/store.js';
import { createNullRunStore } from '../extensions/runs/store.js';

describe('saved policies', () => {
  it('saves, resets, validates and falls back from invalid rows', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'policy-'));
    const path = join(dir, 'runs.sqlite');
    const store = createPolicyStore(path, DEFAULT_POLICY, () => {});
    const app = await buildApp({
      dataSource: createMockDataSource(),
      dataSourceKind: 'mock',
      policy: DEFAULT_POLICY,
      runStore: createNullRunStore(),
      policyStore: store,
    });
    const global = { ...DEFAULT_POLICY, minimumOutageHours: 5 };
    const incident = { ...DEFAULT_POLICY, minimumOutageHours: 6 };
    const settings = '/api/policy/settings';
    const url = '/api/incidents/test/policy';
    expect((await app.inject(url)).json()).toEqual({ policy: DEFAULT_POLICY, source: 'config' });
    expect(
      (await app.inject({ method: 'PUT', url: '/api/policy', payload: global })).json(),
    ).toEqual({ policy: global, source: 'global' });
    expect((await app.inject('/api/policy')).json()).toEqual(global);
    expect((await app.inject(url)).json()).toEqual({ policy: global, source: 'global' });
    expect((await app.inject({ method: 'PUT', url, payload: incident })).json()).toEqual({
      policy: incident,
      source: 'incident',
    });
    expect((await app.inject({ method: 'PUT', url, payload: {} })).statusCode).toBe(400);
    expect((await app.inject({ method: 'PUT', url: '/api/policy', payload: {} })).statusCode).toBe(
      400,
    );
    const db = new DatabaseSync(path);
    db.prepare('UPDATE policy_settings SET policy = ? WHERE scope = ?').run('{', 'incident:test');
    expect((await app.inject(url)).json()).toEqual({ policy: global, source: 'global' });
    db.prepare('UPDATE policy_settings SET policy = ? WHERE scope = ?').run('{}', 'global');
    expect((await app.inject(url)).json()).toEqual({ policy: DEFAULT_POLICY, source: 'config' });
    db.close();
    await app.inject({ method: 'PUT', url: '/api/policy', payload: global });
    await app.inject({ method: 'PUT', url, payload: incident });
    expect((await app.inject({ method: 'DELETE', url })).json()).toEqual({
      policy: global,
      source: 'global',
    });
    expect((await app.inject({ method: 'DELETE', url: '/api/policy' })).json()).toEqual({
      policy: DEFAULT_POLICY,
      source: 'config',
    });
    expect((await app.inject(settings)).json()).toEqual({
      policy: DEFAULT_POLICY,
      source: 'config',
    });
    await app.close();
    rmSync(dir, { recursive: true, force: true });
  });
});
