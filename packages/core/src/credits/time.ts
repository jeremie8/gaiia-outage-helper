export const HOUR_MS = 3_600_000;
export const DAY_MS = 24 * HOUR_MS;

export function parseIso(value: string): number {
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) throw new RangeError(`invalid ISO date-time: ${value}`);
  return ms;
}
