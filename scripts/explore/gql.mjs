// Usage: node --env-file=.env scripts/explore/gql.mjs <query-file|-> [variables-json]
import { readFileSync } from 'node:fs';
const key = process.env.GAIIA_API_KEY;
if (!key) { console.error('GAIIA_API_KEY missing'); process.exit(1); }
const src = process.argv[2] === '-' || !process.argv[2] ? readFileSync(0, 'utf8') : readFileSync(process.argv[2], 'utf8');
const variables = process.argv[3] ? JSON.parse(process.argv[3]) : undefined;
const res = await fetch('https://api.gaiia.com/api/v1', {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'X-Gaiia-Api-Key': key },
  body: JSON.stringify({ query: src, variables }),
});
const headers = Object.fromEntries([...res.headers].filter(([k]) => /rate|limit|cost|retry/i.test(k)));
if (Object.keys(headers).length) console.error('headers:', JSON.stringify(headers));
console.error('status:', res.status);
process.stdout.write(JSON.stringify(await res.json(), null, 2) + '\n');
