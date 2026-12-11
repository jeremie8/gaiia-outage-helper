import { dataSourceKindSchema, type DataSourceKind } from '@oca/shared';

export const API_PORT = 3001;

export function resolveDataSource(env: NodeJS.ProcessEnv): DataSourceKind {
  const requested = dataSourceKindSchema.optional().safeParse(env.DATA_SOURCE || undefined);
  if (!requested.success) {
    throw new Error(`DATA_SOURCE must be "live" or "mock", got "${env.DATA_SOURCE}"`);
  }
  if (requested.data === 'mock' || !env.GAIIA_API_KEY) return 'mock';
  return 'live';
}
