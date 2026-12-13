import { readFile } from 'node:fs/promises';
import { DEFAULT_POLICY, incidentContextSchema } from '@oca/shared';
import { expect, it } from 'vitest';
import { computeCredits } from '../../../packages/core/src/index.js';

const path = new URL('../../../fixtures/context-synthetic-edge-cases.json', import.meta.url);

it('the synthetic fixture yields the SPEC worked-example credits', async () => {
  const context = incidentContextSchema.parse(JSON.parse(await readFile(path, 'utf8')));
  const { accounts } = computeCredits(context, DEFAULT_POLICY, Date.parse('2026-12-01T00:00:00Z'));
  const credits = Object.fromEntries(
    accounts.flatMap((account) =>
      account.lines.map((line) => [
        line.subscriptionId.replace('synthetic-sub-', ''),
        line.creditCents,
      ]),
    ),
  );
  expect(credits).toEqual({
    'ex01-2h': 0,
    'ex02-exactly-4h': 194,
    'ex03-72h': 580,
    'ex04-74h': 774,
    'ex05-31-day-period': 562,
    'ex06-whole-outage-capped': 5799,
    'ex07-activated-mid-outage': 387,
    'ex08-suspended-before': 0,
    'ex09-suspended-mid-outage': 387,
    'ex10-pending': 0,
    'ex11-cancelled-before': 0,
    'ex12-activated-3h-before-resolution': 0,
    'ex13-no-billing-period': 562,
    'custom-price': 500,
    'discounted-price': 450,
    'quantity-2': 1160,
    'custom-percent': 580,
    router: 0,
    'discount-line': 0,
  });
});
