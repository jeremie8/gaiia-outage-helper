import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { createGaiiaClient, GaiiaError, MAX_RATE_LIMIT_WAIT_MS } from './client.js';
import { ListIncidentsDocument } from './generated/graphql.js';

const API_KEY = 'secret-test-key-123';
const ENDPOINT = 'https://gaiia.test/api/v1';

const incidentsPage = {
  data: { incidents: { nodes: [], pageInfo: { hasNextPage: false, endCursor: null } } },
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function rateLimited(retryAt: string | number) {
  return jsonResponse({
    data: null,
    errors: [{ message: 'Rate limited', extensions: { code: 'RATE_LIMITED', retryAt } }],
  });
}

function fakeFetch(...responses: Response[]) {
  const fn = vi.fn<typeof fetch>();
  for (const response of responses) fn.mockResolvedValueOnce(response);
  return fn;
}

async function catchError(promise: Promise<unknown>): Promise<GaiiaError> {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  if (!(error instanceof GaiiaError)) throw new Error(`expected GaiiaError, got ${String(error)}`);
  return error;
}

const schema = z.object({
  incidents: z.object({
    nodes: z.array(z.unknown()),
    pageInfo: z.object({ hasNextPage: z.boolean(), endCursor: z.string().nullable() }),
  }),
});

const vars = { first: 250, after: null };

describe('createGaiiaClient', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-13T12:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('posts the printed query and variables with the API key header', async () => {
    const fetch = fakeFetch(jsonResponse(incidentsPage));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const data = await client.request(ListIncidentsDocument, vars, schema);

    expect(data).toEqual(incidentsPage.data);
    const [url, init] = fetch.mock.calls[0] ?? [];
    expect(url).toBe(ENDPOINT);
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('X-Gaiia-Api-Key')).toBe(API_KEY);
    const body = z
      .object({ query: z.string(), variables: z.unknown() })
      .parse(JSON.parse(z.string().parse(init?.body)));
    expect(body.variables).toEqual(vars);
    expect(body.query).toContain('query ListIncidents');
  });

  it('rejects missing fields without exposing the response', async () => {
    const fetch = fakeFetch(jsonResponse({ data: { incidents: { nodes: [], secret: API_KEY } } }));
    const client = createGaiiaClient({ apiKey: API_KEY, fetch });
    const error = await catchError(client.request(ListIncidentsDocument, vars, schema));
    expect(error.code).toBe('INVALID_RESPONSE');
    expect(error.message).not.toContain(API_KEY);
  });

  it('accepts extra fields', async () => {
    const fetch = fakeFetch(jsonResponse({ data: { ...incidentsPage.data, extra: 'new' } }));
    const client = createGaiiaClient({ apiKey: API_KEY, fetch });
    await expect(client.request(ListIncidentsDocument, vars, schema)).resolves.toEqual(
      incidentsPage.data,
    );
  });

  it('waits until retryAt then retries once after RATE_LIMITED', async () => {
    const fetch = fakeFetch(rateLimited('2026-12-13T12:00:05.000Z'), jsonResponse(incidentsPage));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const pending = client.request(ListIncidentsDocument, vars, schema);
    await vi.advanceTimersByTimeAsync(4_999);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);

    await expect(pending).resolves.toEqual(incidentsPage.data);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('caps the rate-limit wait at 30 seconds', async () => {
    const fetch = fakeFetch(rateLimited(Date.now() + 10 * 60_000), jsonResponse(incidentsPage));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const pending = client.request(ListIncidentsDocument, vars, schema);
    await vi.advanceTimersByTimeAsync(MAX_RATE_LIMIT_WAIT_MS);

    await expect(pending).resolves.toEqual(incidentsPage.data);
  });

  it('waits the full cap when RATE_LIMITED has no retryAt', async () => {
    const fetch = fakeFetch(
      jsonResponse({ errors: [{ message: 'slow down', extensions: { code: 'RATE_LIMITED' } }] }),
      jsonResponse(incidentsPage),
    );
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const pending = client.request(ListIncidentsDocument, vars, schema);
    await vi.advanceTimersByTimeAsync(MAX_RATE_LIMIT_WAIT_MS - 1);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);

    await expect(pending).resolves.toEqual(incidentsPage.data);
  });

  it('reads retryAt from the X-Rate-Limit-Retry-At header when the extension lacks it', async () => {
    const limited = new Response(
      JSON.stringify({ errors: [{ message: 'slow', extensions: { code: 'RATE_LIMITED' } }] }),
      { headers: { 'X-Rate-Limit-Retry-At': '2026-12-13T12:00:02.000Z' } },
    );
    const fetch = fakeFetch(limited, jsonResponse(incidentsPage));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const pending = client.request(ListIncidentsDocument, vars, schema);
    await vi.advanceTimersByTimeAsync(2_000);

    await expect(pending).resolves.toEqual(incidentsPage.data);
  });

  it('reads a numeric retryAt below 1e12 as epoch seconds', async () => {
    const fetch = fakeFetch(rateLimited(Date.now() / 1000 + 3), jsonResponse(incidentsPage));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const pending = client.request(ListIncidentsDocument, vars, schema);
    await vi.advanceTimersByTimeAsync(2_999);
    expect(fetch).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);

    await expect(pending).resolves.toEqual(incidentsPage.data);
  });

  it('rejects an empty API key', () => {
    expect(() => createGaiiaClient({ apiKey: '', endpoint: ENDPOINT, fetch: fakeFetch() })).toThrow(
      'apiKey',
    );
  });

  it('retries when RATE_LIMITED is not the first error', async () => {
    const fetch = fakeFetch(
      jsonResponse({
        errors: [
          { message: 'other', extensions: { code: 'SOMETHING_ELSE' } },
          { message: 'slow down', extensions: { code: 'RATE_LIMITED', retryAt: Date.now() } },
        ],
      }),
      jsonResponse(incidentsPage),
    );
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const pending = client.request(ListIncidentsDocument, vars, schema);
    await vi.advanceTimersByTimeAsync(0);

    await expect(pending).resolves.toEqual(incidentsPage.data);
  });

  it('throws RATE_LIMITED when the retry is also rate limited', async () => {
    const retryAt = '2026-12-13T12:00:01.000Z';
    const fetch = fakeFetch(rateLimited(retryAt), rateLimited(retryAt));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const pending = catchError(client.request(ListIncidentsDocument, vars, schema));
    await vi.advanceTimersByTimeAsync(1_000);
    const error = await pending;

    expect(error.code).toBe('RATE_LIMITED');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('surfaces EXCESSIVE_PAGINATION (HTTP 500) as a GaiiaError without retrying', async () => {
    const fetch = fakeFetch(
      jsonResponse(
        {
          errors: [
            {
              message: '"first" needs to be less than or equal to 250.',
              extensions: { code: 'EXCESSIVE_PAGINATION' },
            },
          ],
        },
        500,
      ),
    );
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const error = await catchError(client.request(ListIncidentsDocument, { first: 251 }, schema));

    expect(error).toMatchObject({
      code: 'EXCESSIVE_PAGINATION',
      httpStatus: 500,
      message: '"first" needs to be less than or equal to 250.',
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('throws on a top-level error even when partial data is present', async () => {
    const fetch = fakeFetch(
      jsonResponse({
        data: { incident: null },
        errors: [{ message: 'Incident not found', extensions: { code: 'INCIDENT_NOT_FOUND' } }],
      }),
    );
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const error = await catchError(client.request(ListIncidentsDocument, vars, schema));

    expect(error).toMatchObject({ code: 'INCIDENT_NOT_FOUND', httpStatus: 200 });
  });

  it('throws HTTP_ERROR for a non-JSON gateway failure', async () => {
    const fetch = fakeFetch(new Response('<html>Bad Gateway</html>', { status: 502 }));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const error = await catchError(client.request(ListIncidentsDocument, vars, schema));

    expect(error).toMatchObject({ code: 'HTTP_ERROR', httpStatus: 502 });
  });

  it('does not retry a gateway failure', async () => {
    const fetch = fakeFetch(new Response('Bad Gateway', { status: 502 }));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    await catchError(client.request(ListIncidentsDocument, vars, schema));

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('wraps network failures in a NETWORK_ERROR GaiiaError', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new TypeError(`fetch failed ${API_KEY}`));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const error = await catchError(client.request(ListIncidentsDocument, vars, schema));

    expect(error).toMatchObject({ code: 'NETWORK_ERROR', httpStatus: 0 });
    expect(error.message).not.toContain(API_KEY);
  });

  it('wraps a failure while reading the body in a NETWORK_ERROR GaiiaError', async () => {
    const broken = new Response('{}');
    vi.spyOn(broken, 'text').mockRejectedValueOnce(new TypeError(`terminated ${API_KEY}`));
    const client = createGaiiaClient({
      apiKey: API_KEY,
      endpoint: ENDPOINT,
      fetch: fakeFetch(broken),
    });

    const error = await catchError(client.request(ListIncidentsDocument, vars, schema));

    expect(error.code).toBe('NETWORK_ERROR');
    expect(error.message).not.toContain(API_KEY);
  });

  it('throws INVALID_RESPONSE when the body has neither data nor errors', async () => {
    const fetch = fakeFetch(jsonResponse({}));
    const client = createGaiiaClient({ apiKey: API_KEY, endpoint: ENDPOINT, fetch });

    const error = await catchError(client.request(ListIncidentsDocument, vars, schema));

    expect(error.code).toBe('INVALID_RESPONSE');
  });

  it('never includes the API key in error messages', async () => {
    const responses = [
      () =>
        jsonResponse({
          errors: [{ message: `bad key ${API_KEY}`, extensions: { code: 'UNAUTHORIZED' } }],
        }),
      () => jsonResponse({ errors: [{ message: `oops ${API_KEY}` }] }, 500),
      () => new Response(`denied ${API_KEY}`, { status: 401 }),
      () => jsonResponse({ unexpected: API_KEY }),
      () => jsonResponse({ data: null }, 503),
    ];

    for (const response of responses) {
      const client = createGaiiaClient({
        apiKey: API_KEY,
        endpoint: ENDPOINT,
        fetch: fakeFetch(response()),
      });
      const error = await catchError(client.request(ListIncidentsDocument, vars, schema));
      expect(error.message).not.toContain(API_KEY);
      expect(String(error)).not.toContain(API_KEY);
      expect(JSON.stringify(error)).not.toContain(API_KEY);
    }
  });
});
