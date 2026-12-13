import { randomUUID } from 'node:crypto';
import {
  applyPriorRuns,
  buildCsv,
  buildNoteHtml,
  computeCredits,
  explainLine,
  formatMoney,
  runRef,
} from '@oca/core';
import {
  approveRequestSchema,
  idSchema,
  incidentContextSchema,
  type TotalsByCurrency,
} from '@oca/shared';
import type { FastifyPluginCallback } from 'fastify';
import { z } from 'zod';
import { writeNotes } from '../approval/write-notes.js';
import type { DataSource } from '../datasource/types.js';
import type { RunStore } from '../extensions/runs/store.js';

const paramsSchema = z.object({ id: idSchema });

export const approveRoutes: FastifyPluginCallback<{
  dataSource: DataSource;
  runStore: RunStore;
}> = (app, { dataSource, runStore }, done) => {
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
    const priorRuns = await runStore.listForIncident(params.data.id);
    const result = applyPriorRuns(computeCredits(context, body.data.policy, Date.now()), priorRuns);
    const excluded = new Set(body.data.excludedAccountIds);
    const accounts = result.accounts.filter((account) => !excluded.has(account.accountId));
    const totals: TotalsByCurrency = {};
    for (const account of accounts) {
      for (const [currency, cents] of Object.entries(account.totalsByCurrency)) {
        const key = currency as keyof TotalsByCurrency;
        totals[key] = (totals[key] ?? 0) + cents;
      }
    }
    const currencies = new Set([
      ...Object.keys(totals),
      ...Object.keys(body.data.expectedTotalsByCurrency),
    ]);
    if (
      [...currencies].some((currency) => {
        const key = currency as keyof TotalsByCurrency;
        return (totals[key] ?? 0) !== (body.data.expectedTotalsByCurrency[key] ?? 0);
      })
    ) {
      return reply.code(409).send({ error: 'TOTALS_MISMATCH', serverTotals: totals });
    }
    const runNumber = await runStore.nextRunNumber(context.incident.id);
    const ref = runRef(context.incident.id, runNumber);
    const notes = await writeNotes(
      dataSource,
      ref,
      accounts
        .filter((account) => Object.values(account.totalsByCurrency).some((cents) => cents > 0))
        .map((account) => ({
          accountId: account.accountId,
          html: buildNoteHtml(account, context, ref),
        })),
    );
    if (notes.every((note) => note.status !== 'failed')) {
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
            explanation:
              line.deltaCents === undefined
                ? explainLine(line)
                : `${explainLine(line)} Already credited ${formatMoney(line.previouslyCreditedCents ?? 0, line.currency)}; this run adds ${formatMoney(line.deltaCents, line.currency)}.`,
          })),
        ),
        excludedAccountIds: body.data.excludedAccountIds,
        totals,
      });
    }
    return {
      runRef: ref,
      csv: buildCsv({ ...result, accounts, totalsByCurrency: totals }, context, ref),
      csvFileName: `outage-credits-${context.incident.readableId}-R${runNumber}.csv`,
      notes,
    };
  });
  done();
};
