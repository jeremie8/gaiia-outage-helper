import { createGaiiaClient } from '../apps/api/src/gaiia/client.js';
import { seedCustomers } from './seed/customers.js';
import { seedIncidentA } from './seed/incident-a.js';

const log = (line: string) => console.log(line);
const changes = (created: number, existing: number) =>
  created ? `created ${created}, already there ${existing}` : `no changes (${existing})`;

try {
  const apiKey = process.env.GAIIA_API_KEY;
  if (!apiKey) throw new Error('GAIIA_API_KEY is not set. Add it to .env at the repo root.');
  const client = createGaiiaClient({ apiKey });
  const a = await seedIncidentA(client, log);
  const customers = await seedCustomers(client, log);
  log('\nSummary');
  log(`  Incident A (${a.incidentId}): ${a.incident === 'unchanged' ? 'no changes' : a.incident}`);
  log(
    `  Incident A impacted accounts: ${a.addedAccounts ? `added ${a.addedAccounts}` : 'no changes'}`,
  );
  log(`  Seed accounts: ${changes(customers.accountsCreated, customers.accountsExisting)}`);
  log(
    `  Seed subscriptions: ${changes(customers.subscriptionsCreated, customers.subscriptionsExisting)}`,
  );
  log(`  Billing-cycle probe: ${customers.billingCycleProbe}`);
  for (const skipped of customers.skipped) log(`  Skipped ${skipped}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
