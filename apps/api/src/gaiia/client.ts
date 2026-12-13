import type { TypedDocumentNode } from '@graphql-typed-document-node/core';
import { print } from 'graphql';
import { z } from 'zod';

const GAIIA_ENDPOINT = 'https://api.gaiia.com/api/v1';
export const MAX_RATE_LIMIT_WAIT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 30_000;

export class GaiiaError extends Error {
  readonly code: string;
  readonly httpStatus: number;
  readonly retryAt: number | undefined;

  constructor(code: string, message: string, httpStatus: number, retryAt?: number) {
    super(message);
    this.name = 'GaiiaError';
    this.code = code;
    this.httpStatus = httpStatus;
    this.retryAt = retryAt;
  }
}

export interface GaiiaClientOptions {
  apiKey: string;
  endpoint?: string;
  fetch?: typeof globalThis.fetch;
}

export interface GaiiaClient {
  request<TResult, TVariables extends Record<string, unknown>, TOutput>(
    document: TypedDocumentNode<TResult, TVariables>,
    variables: TVariables,
    schema: z.ZodType<TOutput>,
  ): Promise<TOutput>;
  requestUncheckedForSeed<TResult, TVariables extends Record<string, unknown>>(
    document: TypedDocumentNode<TResult, TVariables>,
    variables: TVariables,
  ): Promise<TResult>;
}

const responseSchema = z.object({
  data: z.record(z.string(), z.unknown()).nullish(),
  errors: z
    .array(
      z.object({
        message: z.string(),
        extensions: z
          .object({
            code: z.string().optional().catch(undefined),
            retryAt: z.union([z.string(), z.number()]).optional().catch(undefined),
          })
          .optional(),
      }),
    )
    .optional(),
});

// retryAt's unit is undocumented: numbers below 1e12 are read as epoch seconds.
function parseRetryAt(value: string | number | null | undefined): number | undefined {
  if (value == null) return undefined;
  const ms = typeof value === 'number' ? (value < 1e12 ? value * 1000 : value) : Date.parse(value);
  return Number.isFinite(ms) ? ms : undefined;
}

export function createGaiiaClient({
  apiKey,
  endpoint = GAIIA_ENDPOINT,
  fetch = globalThis.fetch,
}: GaiiaClientOptions): GaiiaClient {
  if (!apiKey) throw new Error('createGaiiaClient needs a non-empty apiKey');
  const redact = (text: string) => text.replaceAll(apiKey, '[redacted]');

  async function post(body: string): Promise<{ response: Response; text: string }> {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Gaiia-Api-Key': apiKey },
        body,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      return { response, text: await response.text() };
    } catch (cause) {
      const reason = cause instanceof Error ? cause.message : String(cause);
      throw new GaiiaError('NETWORK_ERROR', redact(`gaiia request failed: ${reason}`), 0);
    }
  }

  async function send(body: string): Promise<unknown> {
    const { response, text } = await post(body);
    const fail = (code: string, detail: string) =>
      new GaiiaError(code, `gaiia returned ${detail} (HTTP ${response.status})`, response.status);
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw fail(response.ok ? 'INVALID_RESPONSE' : 'HTTP_ERROR', 'a non-JSON body');
    }
    const parsed = responseSchema.safeParse(json);
    if (!parsed.success) throw fail('INVALID_RESPONSE', 'an unexpected body');
    const errors = parsed.data.errors ?? [];
    const entry = errors.find((e) => e.extensions?.code === 'RATE_LIMITED') ?? errors[0];
    if (entry) {
      throw new GaiiaError(
        entry.extensions?.code ?? 'GRAPHQL_ERROR',
        redact(entry.message),
        response.status,
        parseRetryAt(entry.extensions?.retryAt ?? response.headers.get('X-Rate-Limit-Retry-At')),
      );
    }
    if (!response.ok || parsed.data.data == null) {
      throw fail(response.ok ? 'INVALID_RESPONSE' : 'HTTP_ERROR', 'no data');
    }
    return parsed.data.data;
  }

  async function requestData<TResult, TVariables extends Record<string, unknown>>(
    document: TypedDocumentNode<TResult, TVariables>,
    variables: TVariables,
  ): Promise<unknown> {
    const body = JSON.stringify({ query: print(document), variables });
    try {
      return await send(body);
    } catch (error) {
      // Assumes a RATE_LIMITED call never ran, so mutations are retried too (unverified).
      if (!(error instanceof GaiiaError) || error.code !== 'RATE_LIMITED') throw error;
      const waitMs =
        error.retryAt === undefined
          ? MAX_RATE_LIMIT_WAIT_MS
          : Math.min(Math.max(error.retryAt - Date.now(), 0), MAX_RATE_LIMIT_WAIT_MS);
      await new Promise((resolve) => setTimeout(resolve, waitMs));
      return send(body);
    }
  }

  return {
    async request(document, variables, schema) {
      const result = schema.safeParse(await requestData(document, variables));
      if (!result.success) {
        throw new GaiiaError('INVALID_RESPONSE', 'gaiia returned invalid data', 200);
      }
      return result.data;
    },
    async requestUncheckedForSeed(document, variables) {
      return (await requestData(document, variables)) as never;
    },
  };
}
