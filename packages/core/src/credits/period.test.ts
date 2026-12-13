import type { NoBillingPeriodFallback } from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { billingPeriod } from './period.js';

const ms = (iso: string) => Date.parse(iso);

describe('billingPeriod', () => {
  it.each<[string, string, number | null, NoBillingPeriodFallback, string, string, number]>([
    ['day 1, June', '2026-06-10T00:00:00Z', 1, 'calendarMonth', '2026-06-01', '2026-07-01', 30],
    ['day 1, July', '2026-07-10T00:00:00Z', 1, 'calendarMonth', '2026-07-01', '2026-08-01', 31],
    [
      'day 15, before the day',
      '2026-06-10T00:00:00Z',
      15,
      'calendarMonth',
      '2026-05-15',
      '2026-06-15',
      31,
    ],
    [
      'day 15, on the day',
      '2026-06-15T00:00:00Z',
      15,
      'calendarMonth',
      '2026-06-15',
      '2026-07-15',
      30,
    ],
    [
      'day 15, last ms before the day',
      '2026-06-14T23:59:59.999Z',
      15,
      'calendarMonth',
      '2026-05-15',
      '2026-06-15',
      31,
    ],
    [
      'day 31 in February',
      '2026-02-15T00:00:00Z',
      31,
      'calendarMonth',
      '2026-01-31',
      '2026-02-28',
      28,
    ],
    [
      'day 31 from clamped Feb 28',
      '2026-02-28T00:00:00Z',
      31,
      'calendarMonth',
      '2026-02-28',
      '2026-03-31',
      31,
    ],
    [
      'day 31 in a leap February',
      '2028-02-15T00:00:00Z',
      31,
      'calendarMonth',
      '2028-01-31',
      '2028-02-29',
      29,
    ],
    [
      'day 29 in a leap February',
      '2028-02-29T12:00:00Z',
      29,
      'calendarMonth',
      '2028-02-29',
      '2028-03-29',
      29,
    ],
    [
      'day 30 in March',
      '2026-03-01T00:00:00Z',
      30,
      'calendarMonth',
      '2026-02-28',
      '2026-03-30',
      30,
    ],
    [
      'day 31 just before clamped Apr 30',
      '2026-04-29T23:59:59.999Z',
      31,
      'calendarMonth',
      '2026-03-31',
      '2026-04-30',
      30,
    ],
    [
      'period crossing the year',
      '2026-01-05T00:00:00Z',
      20,
      'calendarMonth',
      '2025-12-20',
      '2026-01-20',
      31,
    ],
    [
      'period starting in December',
      '2026-12-25T00:00:00Z',
      20,
      'calendarMonth',
      '2026-12-20',
      '2027-01-20',
      31,
    ],
  ])('%s', (_, at, day, fallback, start, end, days) => {
    expect(billingPeriod(ms(at), day, fallback)).toEqual({
      start: ms(`${start}T00:00:00Z`),
      end: ms(`${end}T00:00:00Z`),
      days,
      source: 'billingPeriodDay',
    });
  });

  it.each<[string, string, string, string, number]>([
    ['July', '2026-07-10T08:00:00Z', '2026-07-01', '2026-08-01', 31],
    ['non-leap February', '2026-02-10T00:00:00Z', '2026-02-01', '2026-03-01', 28],
    ['leap February', '2028-02-10T00:00:00Z', '2028-02-01', '2028-03-01', 29],
  ])('billingPeriodDay null → calendar month: %s', (_, at, start, end, days) => {
    expect(billingPeriod(ms(at), null, 'calendarMonth')).toEqual({
      start: ms(`${start}T00:00:00Z`),
      end: ms(`${end}T00:00:00Z`),
      days,
      source: 'calendarMonth',
    });
  });

  it('billingPeriodDay null → fixed 30 days from the start day', () => {
    expect(billingPeriod(ms('2026-02-10T08:00:00Z'), null, 'fixed30Days')).toEqual({
      start: ms('2026-02-10T00:00:00Z'),
      end: ms('2026-03-12T00:00:00Z'),
      days: 30,
      source: 'fixed30Days',
    });
  });

  it('ignores the fallback when billingPeriodDay is set', () => {
    expect(billingPeriod(ms('2026-02-10T00:00:00Z'), 1, 'fixed30Days')).toMatchObject({
      days: 28,
      source: 'billingPeriodDay',
    });
  });
});
