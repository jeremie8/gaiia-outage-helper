import type { ExplanationStep, Subscription } from '@oca/shared';

export type EffectivePrice = Omit<Extract<ExplanationStep, { kind: 'price' }>, 'kind'> & {
  customPercentSet: boolean;
};

type PriceInput = Pick<
  Subscription,
  'customPriceCents' | 'discountedPriceCents' | 'customPercent' | 'quantity' | 'productVersion'
>;

function unitPrice(subscription: PriceInput): Pick<EffectivePrice, 'source' | 'unitPriceCents'> {
  if (subscription.customPriceCents !== null) {
    return { source: 'customPrice', unitPriceCents: subscription.customPriceCents };
  }
  if (subscription.discountedPriceCents !== null) {
    return { source: 'discountedPrice', unitPriceCents: subscription.discountedPriceCents };
  }
  return { source: 'listPrice', unitPriceCents: subscription.productVersion.priceCents };
}

export function effectivePrice(subscription: PriceInput): EffectivePrice {
  const { source, unitPriceCents } = unitPrice(subscription);
  return {
    source,
    unitPriceCents,
    quantity: subscription.quantity,
    monthlyPriceCents: unitPriceCents * subscription.quantity,
    customPercentSet: subscription.customPercent !== null,
  };
}
