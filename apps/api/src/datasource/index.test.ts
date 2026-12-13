import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createDataSource } from './index.js';

const fixturesDir = fileURLToPath(new URL('../../test/fixtures/basic/', import.meta.url));

function recordingFetch() {
  const calls: unknown[] = [];
  const fetch: typeof globalThis.fetch = (input) => {
    calls.push(input);
    return Promise.resolve(
      Response.json({
        data: { incidents: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } },
      }),
    );
  };
  return { fetch, calls };
}

describe('createDataSource', () => {
  it('uses gaiia when an API key is set', async () => {
    const { fetch, calls } = recordingFetch();
    const dataSource = createDataSource({ GAIIA_API_KEY: 'test-key' }, { fixturesDir, fetch });
    expect(await dataSource.listIncidents()).toEqual([]);
    expect(calls.length).toBeGreaterThan(0);
  });

  it.each([
    ['DATA_SOURCE=mock', { DATA_SOURCE: 'mock', GAIIA_API_KEY: 'test-key' }],
    ['no API key', {}],
    ['DATA_SOURCE=live but no API key', { DATA_SOURCE: 'live' }],
  ])('uses the fixtures with %s', async (_label, env) => {
    const { fetch, calls } = recordingFetch();
    const dataSource = createDataSource(env, { fixturesDir, fetch });
    expect((await dataSource.listIncidents()).map((i) => i.id)).toEqual(['incident_a']);
    expect(calls).toHaveLength(0);
  });
});
