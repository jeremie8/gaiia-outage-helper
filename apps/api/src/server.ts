import { buildApp } from './app.js';
import { API_PORT, resolveDataSource } from './config.js';
import { createDataSource } from './datasource/index.js';
import { loadPolicy } from './policy/load.js';

const policy = await loadPolicy(process.env.CREDIT_POLICY_FILE || undefined);
let dataSource;
try {
  dataSource = createDataSource(process.env);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
}
const app = await buildApp({
  dataSource,
  dataSourceKind: resolveDataSource(process.env),
  policy,
  policyPath: process.env.CREDIT_POLICY_FILE || undefined,
  logger: true,
});
await app.listen({ port: API_PORT });
