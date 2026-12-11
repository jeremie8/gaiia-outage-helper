import { buildApp } from './app.js';
import { API_PORT, resolveDataSource } from './config.js';

const app = await buildApp({ dataSource: resolveDataSource(process.env), logger: true });
await app.listen({ port: API_PORT });
