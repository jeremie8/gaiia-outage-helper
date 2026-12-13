import { createGaiiaClient, type GaiiaClient } from '../apps/api/src/gaiia/client.js';
import { seedExtraIncidents } from './seed/extra-incidents.js';
import { seedCustomers } from './seed/customers.js';
import { snapshotFixtures } from './seed/fixtures.js';
import { seedIncidentA } from './seed/incident-a.js';
import { resolveIncidentB, seedIncidentB } from './seed/incident-b.js';
import { checkNoteHtml } from './seed/note-check.js';
import { parseSeedFlags } from './seed/flags.js';
import { resetNotes } from './seed/reset-notes.js';

const log = (line: string) => console.log(line);
const changes = (created: number, existing: number) =>
  created ? `created ${created}, already there ${existing}` : `no changes (${existing})`;

async function seed(client: GaiiaClient, checkNotes: boolean) {
  const a = await seedIncidentA(client, log);
  const extra = await seedExtraIncidents(client, Date.now());
  const customers = await seedCustomers(client, log);
  const b = await seedIncidentB(client, log, customers);
  const noteCheck = checkNotes ? await checkNoteHtml(client, a.firstAccountId) : null;
  const fixtures = await snapshotFixtures(client, [
    a.incidentId,
    b.incidentId,
    ...extra.map((item) => item.id),
  ]);
  log('\nSummary');
  log(`  Incident A (${a.incidentId}): ${a.incident === 'unchanged' ? 'no changes' : a.incident}`);
  log(
    `  Incident A impacted accounts: ${a.addedAccounts ? `added ${a.addedAccounts}` : 'no changes'}`,
  );
  for (const item of extra)
    log(`  ${item.name} (${item.id}): ${item.incident}, added ${item.addedAccounts} accounts`);
  log(`  Seed accounts: ${changes(customers.accountsCreated, customers.accountsExisting)}`);
  log(
    `  Seed subscriptions: ${changes(customers.subscriptionsCreated, customers.subscriptionsExisting)}`,
  );
  log(`  Billing-cycle probe: ${customers.billingCycleProbe}`);
  for (const skipped of customers.skipped) log(`  Skipped ${skipped}`);
  log(`  Incident B (${b.incidentId}): ${b.incident === 'unchanged' ? 'no changes' : b.incident}`);
  log(`  Incident B status: ${b.status} since ${b.startedAt}`);
  log(
    `  Incident B impacted accounts: ${b.addedAccounts ? `added ${b.addedAccounts}` : 'no changes'}`,
  );
  if (noteCheck) {
    log(
      `  Note HTML check on ${a.firstAccountId}: comment ${noteCheck.commentKept ? 'kept' : 'stripped'}, stored as ${noteCheck.stored}`,
    );
  }
  log(`  Fixtures (existing incident ${fixtures.existingIncidentId}):`);
  log(`    ${fixtures.written.length ? `wrote ${fixtures.written.join(', ')}` : 'no changes'}`);
  if (fixtures.written.length && fixtures.unchanged.length) {
    log(`    unchanged ${fixtures.unchanged.join(', ')}`);
  }
}

try {
  const values = parseSeedFlags(process.argv.slice(2));
  const apiKey = process.env.GAIIA_API_KEY;
  if (!apiKey) throw new Error('GAIIA_API_KEY is not set. Add it to .env at the repo root.');
  const client = createGaiiaClient({ apiKey });
  if (values['reset-notes']) {
    if (!(await resetNotes(client, log))) process.exitCode = 1;
  } else if (values.resolve) {
    await resolveIncidentB(client, log, Date.now());
  } else {
    await seed(client, values['check-notes']);
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
