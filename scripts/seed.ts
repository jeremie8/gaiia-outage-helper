import { createGaiiaClient } from '../apps/api/src/gaiia/client.js';
import { seedIncidentA } from './seed/incident-a.js';

const log = (line: string) => console.log(line);

try {
  const apiKey = process.env.GAIIA_API_KEY;
  if (!apiKey) throw new Error('GAIIA_API_KEY is not set. Add it to .env at the repo root.');
  const a = await seedIncidentA(createGaiiaClient({ apiKey }), log);
  log('\nSummary');
  log(`  Incident A (${a.incidentId}): ${a.incident === 'unchanged' ? 'no changes' : a.incident}`);
  log(
    `  Incident A impacted accounts: ${a.addedAccounts ? `added ${a.addedAccounts}` : 'no changes'}`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
