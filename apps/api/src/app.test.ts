import { DEFAULT_POLICY, parseHealthResponse } from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { buildApp } from './app.js';
import { resolveDataSource } from './config.js';
import { createMockDataSource } from './datasource/mock.js';

describe('GET /api/health', () => {
  it('reports ok and the data source', async () => {
    const app = await buildApp({
      dataSource: createMockDataSource(),
      dataSourceKind: 'mock',
      policy: DEFAULT_POLICY,
    });
    const res = await app.inject({ method: 'GET', url: '/api/health' });
    await app.close();

    expect(res.statusCode).toBe(200);
    expect(parseHealthResponse(res.json())).toEqual({ ok: true, dataSource: 'mock' });
  });
});

describe('resolveDataSource', () => {
  it('is live when an API key is set', () => {
    expect(resolveDataSource({ GAIIA_API_KEY: 'key' })).toBe('live');
  });

  it('is mock when no API key is set', () => {
    expect(resolveDataSource({})).toBe('mock');
  });

  it('is mock when DATA_SOURCE=mock, even with an API key', () => {
    expect(resolveDataSource({ GAIIA_API_KEY: 'key', DATA_SOURCE: 'mock' })).toBe('mock');
  });

  it('rejects an unknown DATA_SOURCE instead of falling back to live', () => {
    expect(() => resolveDataSource({ GAIIA_API_KEY: 'key', DATA_SOURCE: 'mok' })).toThrow(
      'DATA_SOURCE',
    );
  });

  it('treats an empty DATA_SOURCE as unset', () => {
    expect(resolveDataSource({ GAIIA_API_KEY: 'key', DATA_SOURCE: '' })).toBe('live');
  });
});

describe('GET /api/policy', () => {
  it('returns the injected policy', async () => {
    const policy = { ...DEFAULT_POLICY, minimumOutageHours: 8 };
    const app = await buildApp({
      dataSource: createMockDataSource(),
      dataSourceKind: 'mock',
      policy,
    });
    const res = await app.inject({ method: 'GET', url: '/api/policy' });
    await app.close();

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual(policy);
  });
});
