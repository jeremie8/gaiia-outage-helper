import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createGaiiaClient } from './client.js';
import { ListIncidentsDocument } from './generated/graphql.js';
import { MAX_PAGE_SIZE, paginate, type Connection } from './paginate.js';

function incident(id: string) {
  return {
    id,
    readableId: 1,
    name: `[JV-POC] ${id}`,
    status: 'RESOLVED',
    severity: 'HIGH',
    startedAt: '2026-01-01T00:00:00.000Z',
    resolvedAt: null,
    estimatedResolvedAt: null,
  };
}

function incidentsResponse(ids: string[], endCursor: string | null) {
  return new Response(
    JSON.stringify({
      data: {
        incidents: {
          nodes: ids.map(incident),
          pageInfo: { hasNextPage: endCursor !== null, endCursor },
        },
      },
    }),
  );
}

describe('paginate', () => {
  it('follows endCursor across three pages through the client', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockResolvedValueOnce(incidentsResponse(['incident_a', 'incident_b'], 'c1'))
      .mockResolvedValueOnce(incidentsResponse(['incident_c'], 'c2'))
      .mockResolvedValueOnce(incidentsResponse(['incident_d'], null));
    const client = createGaiiaClient({ apiKey: 'k', endpoint: 'https://gaiia.test', fetch });

    const incidents = await paginate(
      async (page) => {
        const data = await client.request(
          ListIncidentsDocument,
          page,
          z.object({
            incidents: z.object({
              nodes: z.array(z.object({ id: z.string() })),
              pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
            }),
          }),
        );
        return data.incidents;
      },
      { maxPageSize: MAX_PAGE_SIZE.default },
    );

    expect(incidents.map((i) => i.id)).toEqual([
      'incident_a',
      'incident_b',
      'incident_c',
      'incident_d',
    ]);
    const bodySchema = z.object({ variables: z.unknown() });
    const variables = fetch.mock.calls.map(
      ([, init]) => bodySchema.parse(JSON.parse(z.string().parse(init?.body))).variables,
    );
    expect(variables).toEqual([
      { first: 250, after: null },
      { first: 250, after: 'c1' },
      { first: 250, after: 'c2' },
    ]);
  });

  it('requests the given page size', async () => {
    const fetchPage = vi.fn((): Promise<Connection<number>> =>
      Promise.resolve({
        nodes: [1],
        pageInfo: { hasNextPage: false, endCursor: null },
      }),
    );

    await paginate(fetchPage, { pageSize: 50, maxPageSize: MAX_PAGE_SIZE.default });

    expect(fetchPage).toHaveBeenCalledWith({ first: 50, after: null });
  });

  it('defaults to the field max for billing subscriptions', async () => {
    const fetchPage = vi.fn((): Promise<Connection<number>> =>
      Promise.resolve({
        nodes: [],
        pageInfo: { hasNextPage: false, endCursor: null },
      }),
    );

    await paginate(fetchPage, { maxPageSize: MAX_PAGE_SIZE.billingSubscriptions });

    expect(fetchPage).toHaveBeenCalledWith({ first: 100, after: null });
  });

  it.each([0, 101, 1.5])('rejects invalid page size %s', async (pageSize) => {
    const fetchPage = vi.fn();

    await expect(
      paginate(fetchPage, { pageSize, maxPageSize: MAX_PAGE_SIZE.billingSubscriptions }),
    ).rejects.toThrow(RangeError);
    expect(fetchPage).not.toHaveBeenCalled();
  });

  it('stops when gaiia reports another page without a new cursor', async () => {
    const fetchPage = vi.fn((): Promise<Connection<number>> =>
      Promise.resolve({
        nodes: [1],
        pageInfo: { hasNextPage: true, endCursor: null },
      }),
    );

    await expect(paginate(fetchPage, { maxPageSize: MAX_PAGE_SIZE.default })).rejects.toThrow(
      'endCursor',
    );
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});
