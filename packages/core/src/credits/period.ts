import type { NoBillingPeriodFallback } from '@oca/shared';
import { DAY_MS } from './time.js';

export interface BillingPeriod {
  start: number;
  /** Exclusive. */
  end: number;
  days: number;
  source: 'billingPeriodDay' | NoBillingPeriodFallback;
}

function periodStart(year: number, month: number, day: number): number {
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return Date.UTC(year, month, Math.min(day, daysInMonth));
}

function monthlyPeriod(at: number, day: number): { start: number; end: number } {
  const date = new Date(at);
  const year = date.getUTCFullYear();
  // Date.UTC rolls month -1 and 12 into the adjacent year.
  const month = date.getUTCMonth() - (at < periodStart(year, date.getUTCMonth(), day) ? 1 : 0);
  return { start: periodStart(year, month, day), end: periodStart(year, month + 1, day) };
}

export function billingPeriod(
  at: number,
  billingPeriodDay: number | null,
  fallback: NoBillingPeriodFallback,
): BillingPeriod {
  if (billingPeriodDay === null && fallback === 'fixed30Days') {
    const start = Math.floor(at / DAY_MS) * DAY_MS;
    return { start, end: start + 30 * DAY_MS, days: 30, source: 'fixed30Days' };
  }
  const { start, end } = monthlyPeriod(at, billingPeriodDay ?? 1);
  return {
    start,
    end,
    days: (end - start) / DAY_MS,
    source: billingPeriodDay === null ? 'calendarMonth' : 'billingPeriodDay',
  };
}
