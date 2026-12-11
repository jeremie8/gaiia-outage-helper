import { describe, expect, it } from 'vitest';
import { sumCents } from './index.js';

describe('sumCents', () => {
  it('sums integer cents', () => {
    expect(sumCents([1999, 1, 500])).toBe(2500);
  });

  it('returns 0 for no amounts', () => {
    expect(sumCents([])).toBe(0);
  });
});
