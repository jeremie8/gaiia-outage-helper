import { expect, it } from 'vitest';
import { sumTotals } from './totals.js';

it('sums account totals in each currency and handles empty input', () => {
  expect(sumTotals([])).toEqual({});
  expect(
    sumTotals([
      { accountId: 'a', lines: [], totalsByCurrency: { USD: 20, CAD: 3 } },
      { accountId: 'b', lines: [], totalsByCurrency: { USD: 7, EUR: 5 } },
    ]),
  ).toEqual({ USD: 27, CAD: 3, EUR: 5 });
});
