import { creditRunSummarySchema, idSchema } from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';
import { z } from 'zod';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createSqliteRunStore } from './sqlite-store.js';
import type { RunStore } from './store.js';

export function runsDbPath(env: NodeJS.ProcessEnv): string {
  const path =
    env.RUNS_DB_PATH ??
    fileURLToPath(new URL('../../../../../data/credit-runs.sqlite', import.meta.url));
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  return path;
}

export function createRunStore(env: NodeJS.ProcessEnv): RunStore {
  return createSqliteRunStore(runsDbPath(env));
}

export const registerRunsExtension: FastifyPluginCallback<{ runStore: RunStore }> = (
  app,
  { runStore },
  done,
) => {
  app.get('/api/incidents/:id/runs', async (request, reply) => {
    const params = z.object({ id: idSchema }).safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    return (await runStore.listForIncident(params.data.id)).map((run) =>
      creditRunSummarySchema.parse(run),
    );
  });
  app.get('/api/runs/:runId', async (request, reply) => {
    const params = z.object({ runId: idSchema }).safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    const run = await runStore.get(params.data.runId);
    return run ?? reply.code(404).send({ error: 'RUN_NOT_FOUND' });
  });
  done();
};
