import { buildApp } from './app.js';
import { API_PORT, resolveDataSource } from './config.js';
import { loadPolicy } from './policy/load.js';

const policy = await loadPolicy(process.env.CREDIT_POLICY_FILE || undefined);
const app = await buildApp({
  dataSource: resolveDataSource(process.env),
  policy,
  logger: true,
});
await app.listen({ port: API_PORT });
