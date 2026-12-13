import type { CreditPolicy, DataSourceKind } from '@oca/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import { healthRoutes } from './routes/health.js';
import { policyRoutes } from './routes/policy.js';

export interface AppOptions {
  dataSource: DataSourceKind;
  policy: CreditPolicy;
  logger?: boolean;
}

export async function buildApp({
  dataSource,
  policy,
  logger = false,
}: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger });
  await app.register(healthRoutes, { dataSource });
  await app.register(policyRoutes, { policy });
  return app;
}
