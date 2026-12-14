import {
  DEFAULT_POLICY,
  incidentContextResponseSchema,
  incidentListResponseSchema,
} from '@oca/shared';
import { describe, expect, it, vi } from 'vitest';
import { buildApp } from '../app.js';
import { createMockDataSource } from '../datasource/mock.js';
import { DataSourceError, type DataSource } from '../datasource/types.js';
import { createNullRunStore } from '../extensions/runs/store.js';
import { GaiiaError } from '../gaiia/client.js';

const mock = createMockDataSource();
async function setup(overrides: Partial<DataSource> = {}) {
  const dataSource = { ...mock, ...overrides };
  return buildApp({
    dataSource,
    dataSourceKind: 'mock',
    policy: DEFAULT_POLICY,
    runStore: createNullRunStore(),
  });
}

describe('incident routes', () => {
  it('sorts resolved first and each status by start time', async () => {
    const [sample] = await mock.listIncidents();
    if (!sample) throw new Error('fixture has no incidents');
    const make = (id: string, status: 'RESOLVED' | 'ONGOING', startedAt: string) => ({
      ...sample,
      id,
      status,
      startedAt,
      resolvedAt: status === 'RESOLVED' ? '2026-12-31T00:00:00Z' : null,
    });
    const rows = [
      make('ongoing-new', 'ONGOING', '2026-12-01T00:00:00Z'),
      make('resolved-old', 'RESOLVED', '2026-01-01T00:00:00Z'),
      make('ongoing-old', 'ONGOING', '2026-02-01T00:00:00Z'),
      make('resolved-new', 'RESOLVED', '2026-03-01T00:00:00Z'),
    ];
    const app = await setup({ listIncidents: () => Promise.resolve(rows) });
    const response = await app.inject('/api/incidents');
    expect(incidentListResponseSchema.parse(response.json()).map((row) => row.id)).toEqual([
      'resolved-new',
      'resolved-old',
      'ongoing-new',
      'ongoing-old',
    ]);
    await app.close();
  });

  it('serves real fixture contexts and caches by id until fresh is requested', async () => {
    const [incident] = await mock.listIncidents();
    if (!incident) throw new Error('fixture has no incidents');
    const getIncidentContext = vi.fn((id: string) => mock.getIncidentContext(id));
    const app = await setup({ getIncidentContext });
    const url = `/api/incidents/${incident.id}/context`;
    const response = await app.inject(url);
    const context = incidentContextResponseSchema.parse(response.json());
    expect(context.priorRuns).toEqual([]);
    expect(context.accounts.length).toBeGreaterThan(0);
    expect(context.subscriptions.length).toBeGreaterThan(0);
    await app.inject(url);
    await app.inject(`${url}?fresh=1`);
    await app.inject(url);
    expect(getIncidentContext).toHaveBeenCalledTimes(2);
    await app.close();
  });

  it('rejects repeated fresh parameters and does not cache failed fetches', async () => {
    const [incident] = await mock.listIncidents();
    if (!incident) throw new Error('fixture has no incidents');
    const getIncidentContext = vi.fn((id: string) => mock.getIncidentContext(id));
    getIncidentContext.mockRejectedValueOnce(new Error('failed'));
    const app = await setup({ getIncidentContext });
    const url = `/api/incidents/${incident.id}/context`;
    expect((await app.inject(`${url}?fresh=1&fresh=1`)).json()).toEqual({
      error: 'INVALID_REQUEST',
    });
    expect((await app.inject(url)).statusCode).toBe(502);
    expect((await app.inject(url)).statusCode).toBe(200);
    expect(getIncidentContext).toHaveBeenCalledTimes(2);
    await app.close();
  });

  it.each([
    [new DataSourceError('INCIDENT_NOT_FOUND', 'secret'), 404, { error: 'INCIDENT_NOT_FOUND' }],
    [
      new GaiiaError('RATE_LIMITED', 'secret', 429, Date.parse('2026-12-13T12:00:00Z')),
      503,
      { error: 'RATE_LIMITED', retryAt: '2026-12-13T12:00:00.000Z' },
    ],
    [new Error('secret'), 502, { error: 'UPSTREAM_ERROR' }],
  ])('maps errors without exposing details', async (error, status, body) => {
    const app = await setup({ getIncidentContext: () => Promise.reject(error) });
    const response = await app.inject('/api/incidents/missing/context');
    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual(body);
    await app.close();
  });
});

it('logs the error name and gaiia code without its secret message', async () => {
  const app = await setup({
    getIncidentContext: () =>
      Promise.reject(new GaiiaError('INVALID_RESPONSE', 'api-key-secret', 502)),
  });
  const log = vi.spyOn(app.log, 'error');
  const response = await app.inject('/api/incidents/missing/context');
  expect(response.statusCode).toBe(502);
  expect(log).toHaveBeenCalledWith(
    { name: 'GaiiaError', code: 'INVALID_RESPONSE' },
    'Upstream request failed',
  );
  expect(JSON.stringify(log.mock.calls)).not.toContain('api-key-secret');
  await app.close();
});

it('does not log untrusted gaiia error codes', async () => {
  const app = await setup({
    getIncidentContext: () => Promise.reject(new GaiiaError('api-key-secret', 'failure', 502)),
  });
  const log = vi.spyOn(app.log, 'error');
  await app.inject('/api/incidents/missing/context');
  expect(log).toHaveBeenCalledWith(
    { name: 'GaiiaError', code: 'UNKNOWN' },
    'Upstream request failed',
  );
  expect(JSON.stringify(log.mock.calls)).not.toContain('api-key-secret');
  await app.close();
});
