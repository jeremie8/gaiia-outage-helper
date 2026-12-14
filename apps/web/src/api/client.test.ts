import { afterEach, expect, it, vi } from 'vitest';
import { getIncidentContext, getIncidents, getPolicySettings, HttpError } from './client.js';

afterEach(() => vi.unstubAllGlobals());

it('encodes context IDs and requests fresh data only when asked', async () => {
  const fetcher = vi.fn(() => Promise.resolve(Response.json({})));
  vi.stubGlobal('fetch', fetcher);
  await expect(getIncidentContext('a/b', true)).rejects.toThrow();
  expect(fetcher).toHaveBeenCalledWith('/api/incidents/a%2Fb/context?fresh=1', undefined);
  await expect(getIncidentContext('a/b')).rejects.toThrow();
  expect(fetcher).toHaveBeenLastCalledWith('/api/incidents/a%2Fb/context', undefined);
});

it('exposes typed HTTP errors and tolerates non-JSON error bodies', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json({ error: 'UPSTREAM_ERROR' }, { status: 502 }))),
  );
  await expect(getIncidents()).rejects.toMatchObject({
    status: 502,
    body: { error: 'UPSTREAM_ERROR' },
  });
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('bad gateway', { status: 502 }))),
  );
  await expect(getPolicySettings()).rejects.toBeInstanceOf(HttpError);
  await expect(getPolicySettings()).rejects.toMatchObject({ status: 502, body: undefined });
});

it('rejects successful responses that do not match the schema', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json({}))),
  );
  await expect(getIncidents()).rejects.toThrow();
});

it('maps approval conflicts to typed errors', async () => {
  const { approve, IncidentNotResolvedError, TotalsMismatchError } = await import('./client.js');
  const { DEFAULT_POLICY } = await import('@oca/shared');
  const body = { policy: DEFAULT_POLICY, excludedAccountIds: [], expectedTotalsByCurrency: {} };
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ error: 'TOTALS_MISMATCH', serverTotals: { USD: 100 } }, { status: 409 }),
      )
      .mockResolvedValueOnce(Response.json({ error: 'INCIDENT_NOT_RESOLVED' }, { status: 409 })),
  );
  await expect(approve('i', body)).rejects.toMatchObject({ serverTotals: { USD: 100 } });
  await expect(approve('i', body)).rejects.toBeInstanceOf(IncidentNotResolvedError);
  expect(new TotalsMismatchError({})).toBeInstanceOf(Error);
});
