import { randomUUID } from 'node:crypto';
import { rename, rm, writeFile } from 'node:fs/promises';
import { creditPolicySchema, idSchema } from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';
import { z } from 'zod';
import type { PolicyStore } from '../extensions/policy/store.js';

export const policyRoutes: FastifyPluginCallback<{
  policyStore: PolicyStore;
  policyPath: string;
}> = (app, { policyStore, policyPath }, done) => {
  const paramsSchema = z.object({ id: idSchema });
  app.get('/api/policy', () => policyStore.effective().policy);
  app.get('/api/policy/settings', () => policyStore.effective());
  let pending = Promise.resolve();
  app.put('/api/policy', async (request, reply) => {
    const body = creditPolicySchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    const write = pending.then(async () => {
      const temporary = `${policyPath}.${randomUUID()}.tmp`;
      try {
        await writeFile(temporary, `${JSON.stringify(body.data, null, 2)}\n`, { flag: 'wx' });
        await rename(temporary, policyPath);
        policyStore.setDefault(body.data);
      } catch (error) {
        await rm(temporary, { force: true }).catch(() => {});
        throw error;
      }
    });
    pending = write.catch(() => {});
    try {
      await write;
      return policyStore.effective();
    } catch {
      return reply.code(500).send({ error: 'POLICY_WRITE_FAILED' });
    }
  });
  app.get('/api/incidents/:id/policy', (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    return policyStore.effective(params.data.id);
  });
  app.put('/api/incidents/:id/policy', (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    const body = creditPolicySchema.safeParse(request.body);
    if (!params.success || !body.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    policyStore.save(`incident:${params.data.id}`, body.data);
    return policyStore.effective(params.data.id);
  });
  app.delete('/api/incidents/:id/policy', (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    if (!params.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    policyStore.clear(`incident:${params.data.id}`);
    return policyStore.effective(params.data.id);
  });
  done();
};
