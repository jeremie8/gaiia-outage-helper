import { idSchema, incidentContextResponseSchema, incidentListResponseSchema } from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';
import { z } from 'zod';
import { createContextCache } from '../cache/context.js';
import type { DataSource } from '../datasource/types.js';
import type { RunStore } from '../extensions/runs/store.js';

const paramsSchema = z.object({ id: idSchema });
const querySchema = z.object({ fresh: z.string().optional() });

export const incidentRoutes: FastifyPluginCallback<{
  dataSource: DataSource;
  runStore: RunStore;
}> = (app, { dataSource, runStore }, done) => {
  const cache = createContextCache();
  app.get('/api/incidents', async () => {
    const incidents = incidentListResponseSchema.parse(await dataSource.listIncidents());
    return incidents.sort(
      (a, b) =>
        Number(b.status === 'RESOLVED') - Number(a.status === 'RESOLVED') ||
        Date.parse(b.startedAt) - Date.parse(a.startedAt),
    );
  });
  app.get('/api/incidents/:id/context', async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    const query = querySchema.safeParse(request.query);
    if (!params.success || !query.success) {
      return reply.code(400).send({ error: 'INVALID_REQUEST' });
    }
    const { id } = params.data;
    const cached = query.data.fresh === '1' ? undefined : cache.get(id);
    const context =
      cached ??
      incidentContextResponseSchema.parse({
        ...(await dataSource.getIncidentContext(id)),
        priorRuns: [],
      });
    if (!cached) cache.set(id, context);
    try {
      return incidentContextResponseSchema.parse({
        ...context,
        priorRuns: await runStore.listForIncident(id),
      });
    } catch (error) {
      request.log.error({ err: error }, 'Could not read prior runs');
      return { ...context, priorRuns: [] };
    }
  });
  done();
};
