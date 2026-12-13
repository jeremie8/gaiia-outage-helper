import { resolveDataSource } from '../config.js';
import { createGaiiaClient } from '../gaiia/client.js';
import { createLiveDataSource } from './live.js';
import { createMockDataSource } from './mock.js';
import type { DataSource } from './types.js';

export interface CreateDataSourceOptions {
  fixturesDir?: string;
  fetch?: typeof globalThis.fetch;
}

export function createDataSource(
  env: NodeJS.ProcessEnv,
  { fixturesDir, fetch }: CreateDataSourceOptions = {},
): DataSource {
  const apiKey = env.GAIIA_API_KEY;
  if (resolveDataSource(env) === 'mock' || !apiKey) return createMockDataSource(fixturesDir);
  return createLiveDataSource({ client: createGaiiaClient({ apiKey, fetch }) });
}
