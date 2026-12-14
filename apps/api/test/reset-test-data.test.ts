import { DEFAULT_POLICY } from '@oca/shared';
import { expect, it, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import { createMockDataSource } from '../src/datasource/mock.js';
import { createPolicyStore } from '../src/extensions/policy/store.js';
import { createSqliteRunStore } from '../src/extensions/runs/sqlite-store.js';

it.each([false, true])(
  'resets only matching notes and keeps local data on failure=%s',
  async (fail) => {
    const mock = createMockDataSource();
    const incident = (await mock.listIncidents()).find((item) => item.name.startsWith('[JV-POC]'))!;
    const context = await mock.getIncidentContext(incident.id);
    const account = context.incident.impactedAccountIds[0]!;
    const listNotes = vi.fn(() =>
      Promise.resolve([
        { id: 'match', content: '[JV-POC] Outage credit approved Ref: OC-x' },
        { id: 'other', content: 'Ref: OC-x' },
      ]),
    );
    const remove = vi.fn((_account: string, id: string) => {
      if (fail && id === 'match') return Promise.reject(new Error());
      return Promise.resolve();
    });
    const runStore = createSqliteRunStore(':memory:');
    const clear = vi.spyOn(runStore, 'clear');
    const policyStore = createPolicyStore(':memory:', DEFAULT_POLICY, () => {});
    policyStore.save('incident:test', { ...DEFAULT_POLICY, minimumOutageHours: 10 });
    const app = await buildApp({
      dataSourceKind: 'live',
      policy: DEFAULT_POLICY,
      runStore,
      policyStore,
      dataSource: {
        ...mock,
        listIncidents: () =>
          Promise.resolve([
            incident,
            { ...incident, id: 'second' },
            { ...incident, id: 'outside', name: 'Other' },
          ]),
        getIncidentContext: () =>
          Promise.resolve({
            ...context,
            incident: { ...context.incident, impactedAccountIds: [account] },
          }),
        listAccountNotes: listNotes,
        deleteAccountNote: remove,
      },
    });
    const response = await app.inject({ method: 'POST', url: '/api/test-data/reset' });
    expect(response.statusCode).toBe(fail ? 502 : 200);
    expect(response.json()).toEqual(
      fail
        ? { error: 'RESET_INCOMPLETE', deletedNotes: 0, failedNotes: 1 }
        : { deletedNotes: 1, clearedRuns: 0 },
    );
    expect(listNotes).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith(account, 'match');
    expect(clear).toHaveBeenCalledTimes(fail ? 0 : 1);
    expect(policyStore.effective('test').source).toBe(fail ? 'incident' : 'default');
    expect(policyStore.effective().policy).toEqual(DEFAULT_POLICY);
    await app.close();
  },
);

it('resets mock notes in memory', async () => {
  const source = createMockDataSource();
  const incident = (await source.listIncidents()).find((item) => item.name.startsWith('[JV-POC]'))!;
  const account = (await source.getIncidentContext(incident.id)).incident.impactedAccountIds[0]!;
  const note = await source.createAccountNote(account, '[JV-POC] Outage credit approved Ref: OC-x');
  const app = await buildApp({
    dataSource: source,
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore: createSqliteRunStore(':memory:'),
    policyStore: createPolicyStore(':memory:', DEFAULT_POLICY, () => {}),
  });
  expect((await app.inject({ method: 'POST', url: '/api/test-data/reset' })).statusCode).toBe(200);
  expect((await source.listAccountNotes(account)).some((item) => item.id === note.id)).toBe(false);
  await app.close();
});

it('reports an upstream failure if clearing incident policies fails after runs', async () => {
  const source = createMockDataSource();
  const policyStore = createPolicyStore(':memory:', DEFAULT_POLICY, () => {});
  vi.spyOn(policyStore, 'clearIncidents').mockImplementation(() => {
    throw new Error('store failure');
  });
  const runStore = createSqliteRunStore(':memory:');
  const clear = vi.spyOn(runStore, 'clear');
  const app = await buildApp({
    dataSource: { ...source, listIncidents: () => Promise.resolve([]) },
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore,
    policyStore,
  });
  const response = await app.inject({ method: 'POST', url: '/api/test-data/reset' });
  expect(clear).toHaveBeenCalledOnce();
  expect(response.statusCode).toBe(502);
  expect(response.json()).toEqual({ error: 'UPSTREAM_ERROR' });
  await app.close();
});
