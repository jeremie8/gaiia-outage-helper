import type {
  Account,
  AccountCredit,
  CreditLine,
  CreditPolicy,
  CreditResult,
  ExplanationStep,
  IncidentContext,
  NotCreditedReason,
  Subscription,
  TotalsByCurrency,
} from '@oca/shared';
import { checkEligibility } from './eligibility.js';
import { billingPeriod } from './period.js';
import { effectivePrice, type EffectivePrice } from './price.js';
import { DAY_MS, HOUR_MS } from './time.js';
import {
  affectedHours,
  outageWindow,
  serviceInterval,
  windowHours,
  type OutageWindow,
} from './window.js';

const iso = (ms: number) => new Date(ms).toISOString();

function ceilDiv(numerator: bigint, denominator: bigint): number {
  return Number((numerator + denominator - 1n) / denominator);
}

interface LineOutcome {
  steps: ExplanationStep[];
  affectedHours: number;
  creditedDays: number;
  periodDays: number;
  creditCents: number;
  reason: NotCreditedReason | null;
}

function notCredited(
  steps: ExplanationStep[],
  reason: NotCreditedReason,
  {
    affectedHours = 0,
    ...details
  }: { affectedHours?: number; rejectedValue?: string; minimumHours?: number } = {},
): LineOutcome {
  return {
    steps: [...steps, { kind: 'notCredited', reason, ...details }],
    affectedHours,
    creditedDays: 0,
    periodDays: 0,
    creditCents: 0,
    reason,
  };
}

function computeLine(
  subscription: Subscription,
  price: EffectivePrice,
  billingPeriodDay: number | null,
  window: OutageWindow,
  policy: CreditPolicy,
): LineOutcome {
  const { source, unitPriceCents, quantity, monthlyPriceCents } = price;
  const steps: ExplanationStep[] = [
    { kind: 'price', source, unitPriceCents, quantity, monthlyPriceCents },
  ];

  const eligibility = checkEligibility(subscription, policy);
  if (!eligibility.eligible) {
    return notCredited(steps, eligibility.reason, {
      rejectedValue: eligibility.rejectedValue,
    });
  }

  const service = serviceInterval(subscription);
  const hours = affectedHours(window, service);
  const outageHours = windowHours(window);
  steps.push(
    {
      kind: 'outageWindow',
      startedAt: iso(window.start),
      endedAt: iso(window.end),
      hours: outageHours,
      provisional: window.provisional,
    },
    {
      kind: 'serviceOverlap',
      serviceStartAt: service.start === null ? null : iso(service.start),
      serviceEndAt: service.end === null ? null : iso(service.end),
      affectedHours: hours,
      wholeWindow: hours === outageHours,
    },
  );
  if (hours === 0) return notCredited(steps, 'notInService');
  if (hours < policy.minimumOutageHours) {
    return notCredited(steps, 'underMinimum', {
      affectedHours: hours,
      minimumHours: policy.minimumOutageHours,
    });
  }

  const affectedMs = BigInt(Math.round(hours * HOUR_MS));
  const creditedDays = policy.roundUpToWholeDays ? Math.ceil(hours / 24) : hours / 24;
  const creditedMs = policy.roundUpToWholeDays ? BigInt(creditedDays * DAY_MS) : affectedMs;
  steps.push({
    kind: 'rounding',
    affectedHours: hours,
    creditedDays,
    roundedUp: creditedDays * 24 > hours,
  });

  const period = billingPeriod(window.start, billingPeriodDay, policy.noBillingPeriodFallback);
  steps.push({
    kind: 'billingPeriod',
    periodStart: iso(period.start),
    periodEnd: iso(period.end),
    periodDays: period.days,
    source: period.source,
  });

  const monthly = BigInt(price.monthlyPriceCents);
  const periodMs = BigInt(period.days * DAY_MS);
  const roundedCents = ceilDiv(monthly * creditedMs, periodMs);
  steps.push({
    kind: 'proration',
    monthlyPriceCents: price.monthlyPriceCents,
    creditedDays,
    periodDays: period.days,
    rawCents: (price.monthlyPriceCents * creditedDays) / period.days,
    roundedCents,
  });

  let creditCents = roundedCents;
  if (policy.capAtOneBillingPeriod && roundedCents > price.monthlyPriceCents) {
    creditCents = price.monthlyPriceCents;
    steps.push({ kind: 'cap', uncappedCents: roundedCents, capCents: creditCents });
  }

  return {
    steps,
    affectedHours: hours,
    creditedDays,
    periodDays: period.days,
    creditCents,
    reason: null,
  };
}

function sumByCurrency(lines: readonly CreditLine[]): TotalsByCurrency {
  const totals: TotalsByCurrency = {};
  for (const line of lines) {
    if (line.currency === 'UNKNOWN') continue;
    totals[line.currency] = (totals[line.currency] ?? 0) + line.creditCents;
  }
  return totals;
}

function toLine(
  subscription: Subscription,
  account: Account,
  window: OutageWindow,
  policy: CreditPolicy,
): CreditLine {
  const price = effectivePrice(subscription);
  const outcome = computeLine(subscription, price, account.billingPeriodDay, window, policy);
  return {
    subscriptionId: subscription.id,
    accountId: account.id,
    productName: subscription.product.name,
    currency: subscription.productVersion.currency,
    monthlyPriceCents: price.monthlyPriceCents,
    ...outcome,
    credited: outcome.reason === null,
    warnings: price.customPercentSet ? ['customPercentIgnored'] : [],
  };
}

export function computeCredits(
  context: IncidentContext,
  policy: CreditPolicy,
  now: number,
): CreditResult {
  const window = outageWindow(context.incident, now);
  const accountsById = new Map(context.accounts.map((account) => [account.id, account]));
  const linesByAccount = new Map<string, CreditLine[]>();

  for (const subscription of context.subscriptions) {
    const account = accountsById.get(subscription.accountId);
    if (account === undefined) {
      throw new RangeError(
        `subscription ${subscription.id} belongs to account ${subscription.accountId}, which is not in the context`,
      );
    }
    const lines = linesByAccount.get(account.id) ?? [];
    lines.push(toLine(subscription, account, window, policy));
    linesByAccount.set(account.id, lines);
  }

  const accounts = context.accounts.map((account): AccountCredit => {
    const lines = linesByAccount.get(account.id) ?? [];
    return { accountId: account.id, lines, totalsByCurrency: sumByCurrency(lines) };
  });

  return {
    incidentId: context.incident.id,
    policy,
    accounts,
    totalsByCurrency: sumByCurrency(accounts.flatMap((account) => account.lines)),
    computedForWindow: {
      startedAt: iso(window.start),
      endedAt: iso(window.end),
      provisional: window.provisional,
    },
  };
}
