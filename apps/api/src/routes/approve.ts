import { buildCsv, buildNoteHtml, computeCredits, runRef } from '@oca/core';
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

const paramsSchema = z.object({ id: idSchema });

export const approveRoutes: FastifyPluginCallback<{ dataSource: DataSource }> = (
  app,
  { dataSource },
  done,
) => {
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
    const result = computeCredits(context, body.data.policy, Date.now());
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
    const runNumber = 1;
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
    return {
      runRef: ref,
      csv: buildCsv({ ...result, accounts, totalsByCurrency: totals }, context, ref),
      csvFileName: `outage-credits-${context.incident.readableId}-R${runNumber}.csv`,
      notes,
    };
  });
  done();
};
