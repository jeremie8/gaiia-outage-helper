import { creditPolicySchema, idSchema } from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';
import { z } from 'zod';
import type { PolicyStore } from '../extensions/policy/store.js';

export const policyRoutes: FastifyPluginCallback<{ policyStore: PolicyStore }> = (
  app,
  { policyStore },
  done,
) => {
  const paramsSchema = z.object({ id: idSchema });
  app.get('/api/policy', () => policyStore.effective().policy);
  app.get('/api/policy/settings', () => policyStore.effective());
  app.put('/api/policy', (request, reply) => {
    const body = creditPolicySchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });
    policyStore.save('global', body.data);
    return policyStore.effective();
  });
  app.delete('/api/policy', () => {
    policyStore.clear('global');
    return policyStore.effective();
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
