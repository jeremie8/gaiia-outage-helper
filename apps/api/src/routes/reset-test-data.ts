import { selectApprovalNotes } from '@oca/core';
import type { FastifyPluginCallback } from 'fastify';
import type { DataSource } from '../datasource/types.js';
import type { RunStore } from '../extensions/runs/store.js';
import type { PolicyStore } from '../extensions/policy/store.js';

export const resetTestDataRoutes: FastifyPluginCallback<{
  dataSource: DataSource;
  runStore: RunStore;
  policyStore: PolicyStore;
}> = (app, { dataSource, runStore, policyStore }, done) => {
  app.post('/api/test-data/reset', async (_request, reply) => {
    const incidents = (await dataSource.listIncidents({ strict: true })).filter((incident) =>
      incident.name.startsWith('[JV-POC]'),
    );
    const accounts = new Set<string>();
    for (const incident of incidents) {
      const context = await dataSource.getIncidentContext(incident.id);
      for (const id of context.incident.impactedAccountIds) accounts.add(id);
      if (context.warnings?.length) throw new Error('Incomplete incident context');
    }
    let deletedNotes = 0;
    let failedNotes = 0;
    for (const accountId of accounts) {
      for (const note of selectApprovalNotes(await dataSource.listAccountNotes(accountId))) {
        try {
          await dataSource.deleteAccountNote(accountId, note.id);
          deletedNotes++;
        } catch {
          failedNotes++;
        }
      }
    }
    app.log.info({ deletedNotes, failedNotes }, 'Test data reset notes');
    if (failedNotes)
      return reply.code(502).send({ error: 'RESET_INCOMPLETE', deletedNotes, failedNotes });
    const clearedRuns = await runStore.clear();
    policyStore.clearIncidents();
    return { deletedNotes, clearedRuns };
  });
  done();
};
