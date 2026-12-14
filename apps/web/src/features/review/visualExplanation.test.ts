import { describe, expect, it } from 'vitest';
import type { CreditLine } from '@oca/shared';
import { visualExplanation } from './visualExplanation.js';

describe('visual explanation', () => {
  const line = { credited: false, steps: [] } as unknown as CreditLine;
  it.each([
    ['paymentStrategyNotCreditable', 'Payment strategy not credited by policy'],
    ['productTypeNotCreditable', 'Product type not credited by policy'],
    ['categoryNotCreditable', 'Category not credited by policy'],
    ['statusExcluded', 'Subscription status not credited by policy'],
    ['unknownStatus', 'Subscription status is unknown'],
    ['unknownCurrency', 'Currency is unknown'],
    ['notInService', 'Not in service during the outage'],
    ['underMinimum', 'Outage was under the minimum'],
    ['futureReason', 'Not credited'],
    ['toString', 'Not credited'],
  ])('maps %s to %s', (reason, label) => {
    const steps = [{ kind: 'notCredited', reason, rejectedValue: 'OTHER_VALUE', minimumHours: 1 }];
    expect(visualExplanation({ ...line, steps } as CreditLine)).toEqual({ kind: 'reason', label });
  });
  it('handles pending and missing steps', () => {
    expect(
      visualExplanation({
        ...line,
        steps: [{ kind: 'notCredited', reason: 'statusExcluded', rejectedValue: 'PENDING' }],
      }),
    ).toEqual({ kind: 'reason', label: 'Not credited: pending subscription' });
    expect(
      visualExplanation({
        ...line,
        steps: [{ kind: 'notCredited', reason: 'categoryNotCreditable', rejectedValue: 'OTHER' }],
      }),
    ).toEqual({ kind: 'reason', label: "Equipment isn't credited" });
    expect(visualExplanation(line)).toBeNull();
    expect(
      visualExplanation({ ...line, steps: [{ kind: 'notCredited', reason: 'underMinimum' }] }),
    ).toBeNull();
    expect(
      visualExplanation({
        ...line,
        steps: [{ kind: 'bad' }, { kind: 'notCredited', reason: 'notInService' }],
      } as unknown as CreditLine),
    ).toBeNull();
  });
});
