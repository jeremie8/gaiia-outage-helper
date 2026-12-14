import { applyPriorRuns, computeCredits } from '@oca/core';
import {
  DEFAULT_POLICY,
  currencyEnum,
  incidentContextResponseSchema,
  approveResponseSchema,
  type CreditRun,
  type TotalsByCurrency,
} from '@oca/shared';
import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app.js';
import { createMockDataSource } from '../datasource/mock.js';
import type { DataSource } from '../datasource/types.js';
import { createPolicyStore } from '../extensions/policy/store.js';
import { createNullRunStore, type RunStore } from '../extensions/runs/store.js';

async function setup(runStore: RunStore = createNullRunStore()) {
  const mock = createMockDataSource();
  const incident = (await mock.listIncidents()).find((item) => item.status === 'RESOLVED');
  if (!incident) throw new Error('No resolved fixture');
  const context = await mock.getIncidentContext(incident.id);
  const notes = new Map<string, string[]>();
  const createAccountNote = vi.fn((id: string, html: string) => {
    notes.set(id, [...(notes.get(id) ?? []), html]);
    return Promise.resolve({ id: 'note' });
  });
  const getIncidentContext = vi.fn(() => Promise.resolve(context));
  const dataSource: DataSource = {
    ...mock,
    getIncidentContext,
    listAccountNotes: vi.fn((id: string) =>
      Promise.resolve((notes.get(id) ?? []).map((content) => ({ id: 'note', content }))),
    ),
    createAccountNote,
  };
  const app = await buildApp({
    dataSource,
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore,
    policyStore: createPolicyStore(':memory:', DEFAULT_POLICY, () => {}),
  });
  const credits = computeCredits(context, DEFAULT_POLICY, Date.now());
  const payload = (excludedAccountIds: string[] = []) => {
    const totals: TotalsByCurrency = {};
    for (const account of credits.accounts.filter(
      (a) => !excludedAccountIds.includes(a.accountId),
    )) {
      for (const currency of currencyEnum.exclude(['UNKNOWN']).options) {
        const cents = account.totalsByCurrency[currency];
        if (cents !== undefined) totals[currency] = (totals[currency] ?? 0) + cents;
      }
    }
    return { policy: DEFAULT_POLICY, excludedAccountIds, expectedTotalsByCurrency: totals };
  };
  const url = `/api/incidents/${incident.id}/approve`;
  return { app, context, credits, getIncidentContext, createAccountNote, payload, url };
}

describe('approval', () => {
  it('records notices only for payable included accounts and compares the saved policy', async () => {
    const { app, credits, createAccountNote, payload, url, context } = await setup();
    const payable = credits.accounts.filter((account) =>
      Object.values(account.totalsByCurrency).some((cents) => cents > 0),
    );
    expect(payable.length).toBeGreaterThan(1);
    const [included, excluded] = payable;
    if (!included || !excluded) throw new Error('Expected payable accounts');
    const saved = { ...DEFAULT_POLICY, minimumOutageHours: 5 };
    await app.inject({
      method: 'PUT',
      url: `/api/incidents/${context.incident.id}/policy`,
      payload: saved,
    });
    const response = await app.inject({
      method: 'POST',
      url,
      payload: {
        ...payload([excluded.accountId]),
        notices: [
          {
            accountId: included.accountId,
            channel: 'email',
            subject: 'Subject',
            body: 'Final email text',
          },
          { accountId: excluded.accountId, channel: 'sms', body: 'Excluded text' },
        ],
      },
    });
    expect(response.statusCode).toBe(200);
    const result = approveResponseSchema.parse(response.json());
    expect(result.notes.find((note) => note.accountId === included.accountId)?.notice).toBe(
      'email',
    );
    expect(result.notes.some((note) => note.accountId === excluded.accountId)).toBe(false);
    expect(createAccountNote.mock.calls.find(([id]) => id === included.accountId)?.[1]).toContain(
      'Final email text',
    );
    expect(
      createAccountNote.mock.calls.every(([, html]) =>
        html.includes('Policy edited for this run.'),
      ),
    ).toBe(true);
    expect(result.csv).toContain('[edited policy]');
    const retry = await app.inject({
      method: 'POST',
      url,
      payload: {
        ...payload([excluded.accountId]),
        notices: [
          {
            accountId: included.accountId,
            channel: 'email',
            subject: 'Subject',
            body: 'Changed text',
          },
        ],
      },
    });
    expect(
      approveResponseSchema
        .parse(retry.json())
        .notes.find((note) => note.accountId === included.accountId)?.status,
    ).toBe('already-existed');

    await app.close();
  });

  it('creates notes once, reads fresh context, and exports the specified CSV', async () => {
    const { app, context, credits, getIncidentContext, createAccountNote, payload, url } =
      await setup();
    await app.inject(`/api/incidents/${context.incident.id}/context`);
    const first = await app.inject({ method: 'POST', url, payload: payload() });
    expect(first.statusCode).toBe(200);
    const result = approveResponseSchema.parse(first.json());
    expect(result.csv).not.toContain('[edited policy]');
    expect(
      createAccountNote.mock.calls.every(
        ([, html]) => !html.includes('Policy edited for this run.'),
      ),
    ).toBe(true);
    const count = credits.accounts.filter((a) =>
      Object.values(a.totalsByCurrency).some((c) => c > 0),
    ).length;
    expect(count).toBeGreaterThan(0);
    expect(result.notes).toHaveLength(count);
    expect(result.notes.every((n: { status: string }) => n.status === 'created')).toBe(true);
    expect(result.csv.split('\r\n')[0]).toBe(
      'run_ref,incident_id,incident_name,outage_start_utc,outage_end_utc,account_id,account_readable_id,account_name,subscription_id,product_name,currency,monthly_price,credited_days,period_days,credit_amount,explanation',
    );
    expect(result.csvFileName).toBe(`outage-credits-${context.incident.readableId}-R1.csv`);
    const second = await app.inject({ method: 'POST', url, payload: payload() });
    expect(
      approveResponseSchema
        .parse(second.json())
        .notes.every((n: { status: string }) => n.status === 'already-existed'),
    ).toBe(true);
    expect(createAccountNote).toHaveBeenCalledTimes(count);
    expect(getIncidentContext).toHaveBeenCalledTimes(3);
    await app.close();
  });

  it('loads saved runs outside the context cache and approves only the next delta', async () => {
    const runs: CreditRun[] = [];
    const save = vi.fn((run: CreditRun) => {
      runs.push(run);
      return Promise.resolve();
    });
    const runStore: RunStore = {
      clear: () => Promise.resolve(0),
      listForIncident: (id) => Promise.resolve(runs.filter((run) => run.incidentId === id)),
      nextRunNumber: () => Promise.resolve(runs.length + 1),
      save,
      get: (id) => Promise.resolve(runs.find((run) => run.id === id)),
    };
    const { app, context, credits, payload, url, createAccountNote } = await setup(runStore);
    const contextUrl = `/api/incidents/${context.incident.id}/context`;
    expect(
      incidentContextResponseSchema.parse((await app.inject(contextUrl)).json()).priorRuns,
    ).toEqual([]);
    const first = await app.inject({ method: 'POST', url, payload: payload() });
    expect(first.statusCode).toBe(200);
    expect(save).toHaveBeenCalledTimes(1);
    expect(
      incidentContextResponseSchema.parse((await app.inject(contextUrl)).json()).priorRuns,
    ).toEqual(runs);
    expect((await app.inject(`/api/incidents/${context.incident.id}/runs`)).json()).toHaveLength(1);
    expect((await app.inject(`/api/runs/${runs[0]!.id}`)).json()).toEqual(runs[0]);
    const prior = runs[0]!;
    prior.lines.forEach((line) => {
      line.creditCents = Math.floor(line.creditCents / 2);
    });
    const delta = applyPriorRuns(credits, runs);
    const second = await app.inject({
      method: 'POST',
      url,
      payload: {
        ...payload(),
        expectedTotalsByCurrency: delta.totalsByCurrency,
      },
    });
    expect(second.statusCode).toBe(200);
    const response = approveResponseSchema.parse(second.json());
    expect(response.runRef).toBe(`OC-${context.incident.id}-R2`);
    expect(response.csvFileName).toBe(`outage-credits-${context.incident.readableId}-R2.csv`);
    expect(response.csv).toContain(response.runRef);
    expect(
      createAccountNote.mock.calls.some(([, html]) => html.includes(`Ref: ${response.runRef}`)),
    ).toBe(true);
    expect(save).toHaveBeenCalledTimes(2);
    expect(runs[1]!.totals).toEqual(delta.totalsByCurrency);
    expect(runs[1]!.lines.map((line) => line.creditCents)).toEqual(
      delta.accounts.flatMap((account) => account.lines.map((line) => line.deltaCents)),
    );
    await app.close();
  });

  it('retries failed notes with the same run before saving', async () => {
    const runs: CreditRun[] = [];
    const save = vi.fn((run: CreditRun) => {
      runs.push(run);
      return Promise.resolve();
    });
    const runStore: RunStore = {
      clear: () => Promise.resolve(0),
      listForIncident: (id) => Promise.resolve(runs.filter((run) => run.incidentId === id)),
      nextRunNumber: () => Promise.resolve(runs.length + 1),
      save,
      get: (id) => Promise.resolve(runs.find((run) => run.id === id)),
    };
    const { app, context, createAccountNote, payload, url } = await setup(runStore);
    createAccountNote.mockRejectedValueOnce(new Error('failure'));
    const first = approveResponseSchema.parse(
      (await app.inject({ method: 'POST', url, payload: payload() })).json(),
    );
    expect(first.runRef).toBe(`OC-${context.incident.id}-R1`);
    const failed = first.notes.filter((note) => note.status === 'failed');
    const created = first.notes.filter((note) => note.status === 'created');
    expect(failed).toHaveLength(1);
    expect(created.length).toBeGreaterThan(0);
    expect(save).not.toHaveBeenCalled();
    const callsAfterFirst = createAccountNote.mock.calls.length;
    const second = approveResponseSchema.parse(
      (await app.inject({ method: 'POST', url, payload: payload() })).json(),
    );
    expect(second.runRef).toBe(first.runRef);
    expect(second.csvFileName).toBe(first.csvFileName);
    expect(first.csv).toBe('');
    expect(second.csv).not.toBe('');
    expect(
      second.notes.filter((note) => note.status === 'created').map((note) => note.accountId),
    ).toEqual(failed.map((note) => note.accountId));
    expect(second.notes.filter((note) => note.status === 'already-existed')).toHaveLength(
      created.length,
    );
    expect(createAccountNote).toHaveBeenCalledTimes(callsAfterFirst + 1);
    expect(save).toHaveBeenCalledTimes(1);
    expect(runs[0]!.runNumber).toBe(1);
    await app.close();
  });

  it('tolerates run read failures in context but refuses approval', async () => {
    const save = vi.fn();
    const runStore: RunStore = {
      clear: () => Promise.resolve(0),
      listForIncident: () => Promise.reject(new Error('store unavailable')),
      nextRunNumber: () => Promise.resolve(1),
      save,
      get: () => Promise.resolve(undefined),
    };
    const { app, context, payload, url, createAccountNote } = await setup(runStore);
    const response = await app.inject(`/api/incidents/${context.incident.id}/context`);
    expect(response.statusCode).toBe(200);
    expect(incidentContextResponseSchema.parse(response.json()).priorRuns).toEqual([]);
    expect((await app.inject({ method: 'POST', url, payload: payload() })).statusCode).toBe(502);
    expect(createAccountNote).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    await app.close();
  });

  it('continues after a note fails and excludes accounts from notes and CSV', async () => {
    const { app, credits, createAccountNote, payload, url } = await setup();
    const payable = credits.accounts.filter((a) =>
      Object.values(a.totalsByCurrency).some((c) => c > 0),
    );
    expect(payable.length).toBeGreaterThan(2);
    const excluded = payable[0]!.accountId;
    createAccountNote.mockRejectedValueOnce(new Error('failure'));
    const response = await app.inject({ method: 'POST', url, payload: payload([excluded]) });
    expect(response.statusCode).toBe(200);
    const result = approveResponseSchema.parse(response.json());
    expect(result.notes.some((n: { status: string }) => n.status === 'failed')).toBe(true);
    expect(result.notes.some((n: { status: string }) => n.status === 'created')).toBe(true);
    expect(result.notes.some((n: { accountId: string }) => n.accountId === excluded)).toBe(false);
    expect(result.csv).not.toContain(excluded);
    await app.close();
  });

  it('rejects mismatched totals, ongoing incidents, and malformed input without writing notes', async () => {
    const { app, context, getIncidentContext, createAccountNote, payload, url } = await setup();
    const mismatch = await app.inject({
      method: 'POST',
      url,
      payload: { ...payload(), expectedTotalsByCurrency: {} },
    });
    expect(mismatch.statusCode).toBe(409);
    expect(mismatch.json()).toEqual({
      error: 'TOTALS_MISMATCH',
      serverTotals: payload().expectedTotalsByCurrency,
    });
    getIncidentContext.mockResolvedValueOnce({
      ...context,
      incident: { ...context.incident, status: 'ONGOING', resolvedAt: null },
    });
    expect((await app.inject({ method: 'POST', url, payload: payload() })).json()).toEqual({
      error: 'INCIDENT_NOT_RESOLVED',
    });
    expect((await app.inject({ method: 'POST', url, payload: {} })).statusCode).toBe(400);
    expect(
      (
        await app.inject({
          method: 'POST',
          url,
          headers: { 'content-type': 'application/json' },
          payload: '{',
        })
      ).statusCode,
    ).toBe(400);
    expect(createAccountNote).not.toHaveBeenCalled();
    await app.close();
  });
});

it('records an edited policy in notes and CSV', async () => {
  const { app, payload, url, createAccountNote } = await setup();
  const base = payload();
  const policy = { ...base.policy, noticeRequiredContactSubscription: 'edited' };
  const response = await app.inject({ method: 'POST', url, payload: { ...base, policy } });
  expect(response.statusCode).toBe(200);
  const result = approveResponseSchema.parse(response.json());
  expect(result.csv).toContain('[edited policy] ');
  expect(
    createAccountNote.mock.calls.some(([, html]) => html.includes('Policy edited for this run.')),
  ).toBe(true);
  await app.close();
});
