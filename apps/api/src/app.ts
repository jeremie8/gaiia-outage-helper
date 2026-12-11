import type { DataSourceKind } from '@oca/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import { healthRoutes } from './routes/health.js';

export interface AppOptions {
  dataSource: DataSourceKind;
  logger?: boolean;
}

export async function buildApp({
  dataSource,
  logger = false,
}: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger });
  await app.register(healthRoutes, { dataSource });
  return app;
}
