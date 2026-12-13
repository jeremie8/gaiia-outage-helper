import type { Subscription } from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { effectivePrice, type EffectivePrice } from './price.js';

type PriceInput = Parameters<typeof effectivePrice>[0];

const productVersion: Subscription['productVersion'] = {
  id: 'pv-1',
  priceCents: 5799,
  currency: 'USD',
  paymentStrategy: 'RECURRING',
  usageType: 'LICENSED',
};

const base: PriceInput = {
  customPriceCents: null,
  discountedPriceCents: null,
  customPercent: null,
  quantity: 1,
  productVersion,
};

describe('effectivePrice', () => {
  it.each<[string, Partial<PriceInput>, Partial<EffectivePrice>]>([
    ['list price', {}, { source: 'listPrice', unitPriceCents: 5799, monthlyPriceCents: 5799 }],
    [
      'discounted beats list',
      { discountedPriceCents: 4999 },
      { source: 'discountedPrice', unitPriceCents: 4999, monthlyPriceCents: 4999 },
    ],
    [
      'custom beats discounted',
      { customPriceCents: 3000, discountedPriceCents: 4999 },
      { source: 'customPrice', unitPriceCents: 3000, monthlyPriceCents: 3000 },
    ],
    [
      'custom price of 0 still wins',
      { customPriceCents: 0, discountedPriceCents: 4999 },
      { source: 'customPrice', unitPriceCents: 0, monthlyPriceCents: 0 },
    ],
    [
      'quantity 2 doubles the monthly price',
      { quantity: 2 },
      { source: 'listPrice', unitPriceCents: 5799, quantity: 2, monthlyPriceCents: 11598 },
    ],
    [
      'quantity applies to the custom price',
      { customPriceCents: 3000, quantity: 2 },
      { source: 'customPrice', monthlyPriceCents: 6000 },
    ],
  ])('%s', (_, overrides, expected) => {
    expect(effectivePrice({ ...base, ...overrides })).toMatchObject(expected);
  });

  it('reports customPercent without applying it', () => {
    expect(effectivePrice({ ...base, customPercent: 10 })).toEqual({
      source: 'listPrice',
      unitPriceCents: 5799,
      quantity: 1,
      monthlyPriceCents: 5799,
      customPercentSet: true,
    });
    expect(effectivePrice(base).customPercentSet).toBe(false);
  });
});
