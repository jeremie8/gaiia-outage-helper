import { creditPolicySchema, type CreditPolicy } from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';

export const policyRoutes: FastifyPluginCallback<{ policy: CreditPolicy }> = (
  app,
  { policy },
  done,
) => {
  const response = creditPolicySchema.parse(policy);
  app.get('/api/policy', (): CreditPolicy => response);
  done();
};
