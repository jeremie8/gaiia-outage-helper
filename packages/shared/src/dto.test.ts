import { describe, expect, it } from 'vitest';
import { parseHealthResponse } from './index.js';

describe('parseHealthResponse', () => {
  it('accepts a valid health payload', () => {
    expect(parseHealthResponse({ ok: true, dataSource: 'mock' })).toEqual({
      ok: true,
      dataSource: 'mock',
    });
  });

  it('rejects an unknown data source', () => {
    expect(() => parseHealthResponse({ ok: true, dataSource: 'staging' })).toThrow();
  });
});
