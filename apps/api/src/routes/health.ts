import type { DataSourceKind, HealthResponse } from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';

export const healthRoutes: FastifyPluginCallback<{ dataSource: DataSourceKind }> = (
  app,
  { dataSource },
  done,
) => {
  app.get('/api/health', (): HealthResponse => ({ ok: true, dataSource }));
  done();
};
