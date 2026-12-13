import type { Currency } from '@oca/shared';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const CURRENCY_PREFIX: Record<Currency, string> = {
  USD: '$',
  CAD: 'CA$',
  EUR: '€',
  GBP: '£',
  ARS: 'ARS ',
  COP: 'COP ',
  BMD: 'BMD ',
  UNKNOWN: '? ',
};

export function formatMoney(cents: number, currency: Currency): string {
  const units = Math.floor(cents / 100)
    .toString()
    .replace(/\B(?=(\d{3})+$)/g, ',');
  const rest = (cents % 100).toString().padStart(2, '0');
  return `${CURRENCY_PREFIX[currency]}${units}.${rest}`;
}

const pad = (value: number) => value.toString().padStart(2, '0');

export function formatDay(ms: number): string {
  const date = new Date(ms);
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export function formatDateTime(ms: number): string {
  const date = new Date(ms);
  return `${formatDay(ms)} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

// Rounds down so 3h59m59.6s never displays as the 4h minimum; 1e-9 absorbs float error.
export function formatHours(hours: number): string {
  const total = Math.floor(hours * 3600 + 1e-9);
  const seconds = total % 60;
  const minutes = Math.floor(total / 60) % 60;
  const whole = Math.floor(total / 3600);
  if (seconds > 0) return `${whole}h${pad(minutes)}m${pad(seconds)}s`;
  return minutes === 0 ? `${whole}h` : `${whole}h${pad(minutes)}m`;
}

export function formatDays(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}
