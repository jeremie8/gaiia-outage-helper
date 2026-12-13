import {
  currencyEnum,
  type AccountCredit,
  type CreditLine,
  type TotalsByCurrency,
} from '@oca/shared';

export function sumTotals(items: readonly (AccountCredit | CreditLine)[]): TotalsByCurrency {
  const totals: TotalsByCurrency = {};
  for (const item of items) {
    for (const currency of currencyEnum.exclude(['UNKNOWN']).options) {
      const cents =
        'totalsByCurrency' in item
          ? item.totalsByCurrency[currency]
          : item.currency === currency
            ? item.creditCents
            : undefined;
      if (cents !== undefined) totals[currency] = (totals[currency] ?? 0) + cents;
    }
  }
  return totals;
}
