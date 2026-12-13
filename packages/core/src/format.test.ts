import { describe, expect, it } from 'vitest';
import { formatAmount, formatDateTime, formatDays, formatHours, formatMoney } from './format.js';

describe('formatAmount', () => {
  it.each([
    [0, '0.00'],
    [5, '0.05'],
    [580, '5.80'],
    [123456, '1234.56'],
  ])('formats %i cents as %s', (cents, text) => {
    expect(formatAmount(cents)).toBe(text);
  });
});

describe('formatMoney', () => {
  it.each<[number, string]>([
    [0, '$0.00'],
    [5, '$0.05'],
    [100000, '$1,000.00'],
    [123456789, '$1,234,567.89'],
  ])('formats %i cents', (cents, text) => {
    expect(formatMoney(cents, 'USD')).toBe(text);
  });

  it('prefixes currencies without a symbol with their code', () => {
    expect(formatMoney(5799, 'COP')).toBe('COP 57.99');
  });
});

describe('formatHours', () => {
  it.each<[number, string]>([
    [0, '0h'],
    [72, '72h'],
    [4 - 1 / 3600, '3h59m59s'],
    [4 - 0.4 / 3600, '3h59m59s'],
    [3.5, '3h30m'],
    [61 / 60, '1h01m'],
  ])('formats %f hours', (hours, text) => {
    expect(formatHours(hours)).toBe(text);
  });
});

describe('formatDateTime', () => {
  it('formats in UTC across a year boundary', () => {
    expect(formatDateTime(Date.parse('2026-12-31T23:59:00Z'))).toBe('Dec 31 23:59');
    expect(formatDateTime(Date.parse('2027-01-01T00:00:00Z'))).toBe('Jan 1 00:00');
  });
});

describe('formatDays', () => {
  it('uses the singular for one day', () => {
    expect(formatDays(1)).toBe('1 day');
    expect(formatDays(30)).toBe('30 days');
  });
});
