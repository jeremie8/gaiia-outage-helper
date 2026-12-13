import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createMockDataSource } from '../src/datasource/mock.js';
import { toIncidentSummary } from '../src/gaiia/mappers.js';

const fixturesDir = fileURLToPath(new URL('../../../fixtures/', import.meta.url));

describe('committed fixtures', () => {
  it('load through the mock data source, scrubbed, with no notes', async () => {
    const dataSource = createMockDataSource(fixturesDir);
    const incidents = await dataSource.listIncidents();
    expect(incidents.map((incident) => incident.id)).toEqual(
      expect.arrayContaining(['synthetic-edge-cases', 'incident_6tYLvSh5o8VCrYmUoX3Mu6']),
    );

    for (const summary of incidents) {
      const context = await dataSource.getIncidentContext(summary.id);
      expect(toIncidentSummary(context.incident)).toEqual(summary);
      expect(context.accounts).toHaveLength(summary.impactedAccountCount);
      for (const account of context.accounts) {
        const { email, mobilePhone } = account.primaryContact;
        if (email !== null) expect(email).toMatch(/^customer\d+@example\.com$/);
        if (mobilePhone) expect(mobilePhone).toMatch(/^\+1555000\d{4}$/);
        expect(await dataSource.listAccountNotes(account.id)).toEqual([]);
      }
    }
  });
});
