import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import {
  applyPriorRuns,
  buildCsv,
  buildNoteHtml,
  computeCredits,
  describePayableLine,
  runRef,
  sumTotals,
} from '@oca/core';
import {
  approveRequestSchema,
  approveResponseSchema,
  currencyEnum,
  idSchema,
  incidentContextSchema,
} from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';
import { z } from 'zod';
import { writeNotes } from '../approval/write-notes.js';
import type { DataSource } from '../datasource/types.js';
import type { PolicyStore } from '../extensions/policy/store.js';
import type { RunStore } from '../extensions/runs/store.js';

const paramsSchema = z.object({ id: idSchema });

export const approveRoutes: FastifyPluginCallback<{
  dataSource: DataSource;
  runStore: RunStore;
  policyStore: PolicyStore;
}> = (app, { dataSource, runStore, policyStore }, done) => {
  app.post('/api/incidents/:id/approve', async (request, reply) => {
    const params = paramsSchema.safeParse(request.params);
    const body = approveRequestSchema.safeParse(request.body);
    if (!params.success || !body.success) return reply.code(400).send({ error: 'INVALID_REQUEST' });

    const context = incidentContextSchema.parse(
      await dataSource.getIncidentContext(params.data.id),
    );
    if (context.incident.status !== 'RESOLVED' || context.incident.resolvedAt === null) {
      return reply.code(409).send({ error: 'INCIDENT_NOT_RESOLVED' });
    }
    const editedPolicy = !isDeepStrictEqual(
      body.data.policy,
      policyStore.effective(params.data.id).policy,
    );
    await runStore.assertHistoryComplete?.(params.data.id);
    const priorRuns = await runStore.listForIncident(params.data.id);
    const result = applyPriorRuns(computeCredits(context, body.data.policy, Date.now()), priorRuns);
    const excluded = new Set(body.data.excludedAccountIds);
    const accounts = result.accounts.filter((account) => !excluded.has(account.accountId));
    const totals = sumTotals(accounts);
    const expected = body.data.expectedTotalsByCurrency;
    if (
      currencyEnum
        .exclude(['UNKNOWN'])
        .options.some((currency) => (totals[currency] ?? 0) !== (expected[currency] ?? 0))
    ) {
      return reply.code(409).send({ error: 'TOTALS_MISMATCH', serverTotals: totals });
    }
    const runNumber = await runStore.nextRunNumber(context.incident.id);
    const ref = runRef(context.incident.id, runNumber);
    const notices = new Map(body.data.notices.map((notice) => [notice.accountId, notice]));
    const notes = await writeNotes(
      dataSource,
      ref,
      accounts
        .filter((account) => Object.values(account.totalsByCurrency).some((cents) => cents > 0))
        .map((account) => ({
          accountId: account.accountId,
          html: buildNoteHtml(account, context, ref, editedPolicy, notices.get(account.accountId)),
          notice:
            notices.get(account.accountId)?.channel === 'email'
              ? 'email'
              : notices.get(account.accountId)?.channel === 'sms'
                ? 'sms'
                : 'none',
        })),
    );
    const complete = notes.every((note) => note.status !== 'failed');
    if (complete) {
      await runStore.save({
        id: randomUUID(),
        incidentId: context.incident.id,
        runNumber,
        approvedAt: new Date().toISOString(),
        incidentSnapshot: {
          name: context.incident.name,
          startedAt: context.incident.startedAt,
          resolvedAt: context.incident.resolvedAt,
          impactedAccountIds: context.incident.impactedAccountIds,
        },
        policy: body.data.policy,
        lines: result.accounts.flatMap((account) =>
          account.lines.map((line) => ({
            accountId: account.accountId,
            subscriptionId: line.subscriptionId,
            creditCents: line.deltaCents ?? line.creditCents,
            currency: line.currency,
            explanation: describePayableLine(line),
          })),
        ),
        excludedAccountIds: body.data.excludedAccountIds,
        totals,
      });
    }
    return approveResponseSchema.parse({
      runRef: ref,
      csv: complete
        ? buildCsv({ ...result, accounts, totalsByCurrency: totals }, context, ref, editedPolicy)
        : '',
      csvFileName: `outage-credits-${context.incident.readableId}-R${runNumber}.csv`,
      notes,
    });
  });
  done();
};
