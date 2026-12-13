import {
  DEFAULT_POLICY,
  paymentStrategyEnum,
  productCategoryTypeEnum,
  productTypeEnum,
  subscriptionStatusEnum,
  type CreditPolicy,
} from '@oca/shared';
import { describe, expect, it } from 'vitest';
import { checkEligibility, type EligibilityInput } from './eligibility.js';

const internet: EligibilityInput = {
  status: 'ACTIVE',
  productVersion: {
    id: 'pv-1',
    priceCents: 5799,
    currency: 'USD',
    paymentStrategy: 'RECURRING',
    usageType: 'LICENSED',
  },
  product: {
    name: 'Super 500',
    type: 'DEBIT',
    categoryName: 'Internet',
    categoryType: 'INTERNET_PLAN',
  },
};

function withChanges(
  status: Partial<Pick<EligibilityInput, 'status'>>,
  productVersion: Partial<EligibilityInput['productVersion']> = {},
  product: Partial<EligibilityInput['product']> = {},
): EligibilityInput {
  return {
    status: status.status ?? internet.status,
    productVersion: { ...internet.productVersion, ...productVersion },
    product: { ...internet.product, ...product },
  };
}

const allowEverything: CreditPolicy = {
  ...DEFAULT_POLICY,
  creditablePaymentStrategies: paymentStrategyEnum.options,
  creditableProductTypes: productTypeEnum.options,
  creditableCategoryTypes: productCategoryTypeEnum.options,
  excludedStatuses: [],
};

describe('checkEligibility under the default policy', () => {
  it('credits a recurring internet plan', () => {
    expect(checkEligibility(internet, DEFAULT_POLICY)).toEqual({ eligible: true });
  });

  it.each<[string, EligibilityInput, string, string]>([
    [
      'one-time',
      withChanges({}, { paymentStrategy: 'ONE_TIME' }),
      'paymentStrategyNotCreditable',
      'ONE_TIME',
    ],
    [
      'prepaid',
      withChanges({}, { paymentStrategy: 'PREPAID' }),
      'paymentStrategyNotCreditable',
      'PREPAID',
    ],
    ['discount', withChanges({}, {}, { type: 'DISCOUNT' }), 'productTypeNotCreditable', 'DISCOUNT'],
    ['fee', withChanges({}, {}, { type: 'FEE' }), 'productTypeNotCreditable', 'FEE'],
    [
      'equipment (OTHER)',
      withChanges({}, {}, { categoryType: 'OTHER' }),
      'categoryNotCreditable',
      'OTHER',
    ],
    ['pending', withChanges({ status: 'PENDING' }), 'statusExcluded', 'PENDING'],
    ['unknown status', withChanges({ status: 'UNKNOWN' }), 'unknownStatus', 'UNKNOWN'],
    ['unknown currency', withChanges({}, { currency: 'UNKNOWN' }), 'unknownCurrency', 'UNKNOWN'],
  ])('rejects %s', (_, subscription, reason, rejectedValue) => {
    expect(checkEligibility(subscription, DEFAULT_POLICY)).toEqual({
      eligible: false,
      reason,
      rejectedValue,
    });
  });

  it.each(['SUSPENDED', 'CANCELLED'] as const)(
    'leaves %s to the service-interval rule',
    (status) => {
      expect(checkEligibility(withChanges({ status }), DEFAULT_POLICY)).toEqual({ eligible: true });
    },
  );

  it('returns the first failing rule in policy order', () => {
    const everythingWrong = withChanges(
      { status: 'PENDING' },
      { paymentStrategy: 'ONE_TIME', currency: 'UNKNOWN' },
      { type: 'FEE', categoryType: 'OTHER' },
    );
    expect(checkEligibility(everythingWrong, DEFAULT_POLICY)).toMatchObject({
      reason: 'paymentStrategyNotCreditable',
    });
  });
});

describe('checkEligibility with each rule switched', () => {
  it.each<[string, EligibilityInput, Partial<CreditPolicy>]>([
    [
      'prepaid',
      withChanges({}, { paymentStrategy: 'PREPAID' }),
      { creditablePaymentStrategies: ['RECURRING', 'PREPAID'] },
    ],
    ['fee', withChanges({}, {}, { type: 'FEE' }), { creditableProductTypes: ['DEBIT', 'FEE'] }],
    [
      'OTHER category',
      withChanges({}, {}, { categoryType: 'OTHER' }),
      { creditableCategoryTypes: ['INTERNET_PLAN', 'OTHER'] },
    ],
    ['pending', withChanges({ status: 'PENDING' }), { excludedStatuses: [] }],
  ])('credits %s once the policy allows it', (_, subscription, override) => {
    expect(checkEligibility(subscription, { ...DEFAULT_POLICY, ...override })).toEqual({
      eligible: true,
    });
  });

  it.each<[string, Partial<CreditPolicy>, string]>([
    ['recurring', { creditablePaymentStrategies: [] }, 'paymentStrategyNotCreditable'],
    ['debit', { creditableProductTypes: ['FEE'] }, 'productTypeNotCreditable'],
    ['internet plans', { creditableCategoryTypes: ['TV_PLAN'] }, 'categoryNotCreditable'],
    ['active', { excludedStatuses: ['PENDING', 'ACTIVE'] }, 'statusExcluded'],
  ])('rejects %s once the policy excludes it', (_, override, reason) => {
    expect(checkEligibility(internet, { ...DEFAULT_POLICY, ...override })).toMatchObject({
      eligible: false,
      reason,
    });
  });
});

describe('checkEligibility under a policy that allows everything', () => {
  it.each(subscriptionStatusEnum.options.filter((status) => status !== 'UNKNOWN'))(
    'credits status %s',
    (status) => {
      expect(checkEligibility(withChanges({ status }), allowEverything)).toEqual({
        eligible: true,
      });
    },
  );

  it('still rejects status UNKNOWN', () => {
    expect(checkEligibility(withChanges({ status: 'UNKNOWN' }), allowEverything)).toEqual({
      eligible: false,
      reason: 'unknownStatus',
      rejectedValue: 'UNKNOWN',
    });
  });

  it('still rejects currency UNKNOWN', () => {
    expect(checkEligibility(withChanges({}, { currency: 'UNKNOWN' }), allowEverything)).toEqual({
      eligible: false,
      reason: 'unknownCurrency',
      rejectedValue: 'UNKNOWN',
    });
  });
});
