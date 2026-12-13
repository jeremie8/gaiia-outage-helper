import { describe, expect, it } from 'vitest';
import { createMockDataSource } from '../datasource/mock.js';
import { createContextCache } from './context.js';

describe('context cache', () => {
  it('expires entries after 60 seconds independently by id', async () => {
    let now = 0;
    const cache = createContextCache(() => now);
    const source = createMockDataSource();
    const [incident] = await source.listIncidents();
    if (!incident) throw new Error('fixture has no incidents');
    const context = {
      ...(await source.getIncidentContext(incident.id)),
      warnings: [],
      priorRuns: [],
    };
    cache.set('a', context);
    now = 1;
    cache.set('b', context);
    now = 60_000;
    expect(cache.get('a')).toBeUndefined();
    expect(cache.get('b')).toEqual(context);
    now++;
    expect(cache.get('b')).toBeUndefined();
  });
});
