import type { CreditPolicy, DataSourceKind } from '@oca/shared';
import Fastify, { type FastifyInstance } from 'fastify';
import { DataSourceError, type DataSource } from './datasource/types.js';
import { createPolicyStore, type PolicyStore } from './extensions/policy/store.js';
import { createRunStore, registerRunsExtension, runsDbPath } from './extensions/runs/index.js';
import type { RunStore } from './extensions/runs/store.js';
import { GaiiaError } from './gaiia/client.js';
import { approveRoutes } from './routes/approve.js';
import { healthRoutes } from './routes/health.js';
import { incidentRoutes } from './routes/incidents.js';
import { DEFAULT_POLICY_PATH } from './policy/load.js';
import { resetTestDataRoutes } from './routes/reset-test-data.js';
import { policyRoutes } from './routes/policy.js';

export interface AppOptions {
  dataSource: DataSource;
  dataSourceKind: DataSourceKind;
  policy: CreditPolicy;
  logger?: boolean;
  runStore?: RunStore;
  policyStore?: PolicyStore;
  policyPath?: string;
}

export async function buildApp({
  dataSource,
  dataSourceKind,
  policy,
  logger = false,
  runStore = createRunStore(process.env),
  policyStore: suppliedPolicyStore,
  policyPath = DEFAULT_POLICY_PATH,
}: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger });
  const policyStore =
    suppliedPolicyStore ??
    createPolicyStore(runsDbPath(process.env), policy, () =>
      app.log.warn('Ignoring invalid stored policy'),
    );
  app.addHook('onClose', () => policyStore.close());
  const safeCodes = new Set([
    'RATE_LIMITED',
    'ACCOUNT_NOT_FOUND',
    'INCIDENT_NOT_FOUND',
    'INVALID_RESPONSE',
    'NETWORK_ERROR',
    'HTTP_ERROR',
    'GRAPHQL_ERROR',
  ]);
  app.setErrorHandler((error, _request, reply) => {
    const requestLog = (err: unknown) =>
      app.log.error(
        {
          name: err instanceof Error ? err.name : 'UnknownError',
          ...(err instanceof GaiiaError
            ? { code: safeCodes.has(err.code) ? err.code : 'UNKNOWN' }
            : {}),
        },
        'Upstream request failed',
      );
    if (error instanceof DataSourceError && error.code === 'INCIDENT_NOT_FOUND') {
      return reply.code(404).send({ error: 'INCIDENT_NOT_FOUND' });
    }
    if (error instanceof GaiiaError && error.code === 'RATE_LIMITED') {
      const retryAt = error.retryAt === undefined ? undefined : new Date(error.retryAt);
      return reply.code(503).send({
        error: 'RATE_LIMITED',
        ...(retryAt && Number.isFinite(retryAt.getTime())
          ? { retryAt: retryAt.toISOString() }
          : {}),
      });
    }
    if (
      error instanceof Error &&
      'statusCode' in error &&
      typeof error.statusCode === 'number' &&
      error.statusCode >= 400 &&
      error.statusCode < 500
    ) {
      return reply.code(error.statusCode).send({ error: 'INVALID_REQUEST' });
    }
    requestLog(error);
    return reply.code(502).send({ error: 'UPSTREAM_ERROR' });
  });
  await app.register(healthRoutes, { dataSource: dataSourceKind });
  await app.register(policyRoutes, { policyStore, policyPath });
  await app.register(registerRunsExtension, { runStore });
  await app.register(incidentRoutes, { dataSource, runStore });
  await app.register(resetTestDataRoutes, { dataSource, runStore, policyStore });
  await app.register(approveRoutes, { dataSource, runStore, policyStore });
  return app;
}
