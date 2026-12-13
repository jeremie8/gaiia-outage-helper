import { computeCredits } from '@oca/core';
import { DEFAULT_POLICY, approveResponseSchema, type TotalsByCurrency } from '@oca/shared';
import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app.js';
import { createMockDataSource } from '../datasource/mock.js';
import type { DataSource } from '../datasource/types.js';

async function setup() {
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
  const app = await buildApp({ dataSource, dataSourceKind: 'mock', policy: DEFAULT_POLICY });
  const credits = computeCredits(context, DEFAULT_POLICY, Date.now());
  const payload = (excludedAccountIds: string[] = []) => {
    const totals: TotalsByCurrency = {};
    for (const account of credits.accounts.filter(
      (a) => !excludedAccountIds.includes(a.accountId),
    )) {
      for (const [currency, cents] of Object.entries(account.totalsByCurrency)) {
        const key = currency as keyof TotalsByCurrency;
        totals[key] = (totals[key] ?? 0) + cents;
      }
    }
    return { policy: DEFAULT_POLICY, excludedAccountIds, expectedTotalsByCurrency: totals };
  };
  const url = `/api/incidents/${incident.id}/approve`;
  return { app, context, credits, getIncidentContext, createAccountNote, payload, url };
}

describe('approval', () => {
  it('creates notes once, reads fresh context, and exports the specified CSV', async () => {
    const { app, context, credits, getIncidentContext, createAccountNote, payload, url } =
      await setup();
    await app.inject(`/api/incidents/${context.incident.id}/context`);
    const first = await app.inject({ method: 'POST', url, payload: payload() });
    expect(first.statusCode).toBe(200);
    const result = approveResponseSchema.parse(first.json());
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
