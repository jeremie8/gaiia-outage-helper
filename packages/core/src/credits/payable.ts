import type { CreditLine } from '@oca/shared';
import { formatMoney } from '../format.js';
import { explainLine } from './explain.js';

export function payableCents(line: CreditLine): number {
  return line.deltaCents ?? line.creditCents;
}

export function payableLines(lines: readonly CreditLine[]): CreditLine[] {
  return lines.filter((line) => payableCents(line) > 0);
}

export function describePayableLine(line: CreditLine): string {
  const explanation = explainLine(line);
  if (line.deltaCents === undefined) return explanation;
  const money = (cents: number) => formatMoney(cents, line.currency);
  return `${explanation} Already credited ${money(line.previouslyCreditedCents ?? 0)}; this run adds ${money(line.deltaCents)}.`;
}
