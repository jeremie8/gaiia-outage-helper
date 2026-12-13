import { explanationStepSchema, type CreditLine } from '@oca/shared';

const reasons: Record<string, string> = {
  paymentStrategyNotCreditable: 'Payment strategy excluded',
  productTypeNotCreditable: 'Product type excluded',
  categoryNotCreditable: 'Category excluded',
  statusExcluded: 'Status excluded',
  unknownStatus: 'Unknown status',
  unknownCurrency: 'Unknown currency',
  notInService: 'Not in service',
  underMinimum: 'Under minimum outage',
};

export function visualExplanation(line: CreditLine) {
  if (!Array.isArray(line.steps)) return null;
  const rawReason = line.steps.find((step) => step?.kind === 'notCredited');
  if (!line.credited && rawReason) {
    if (
      line.steps.some(
        (step) => step !== rawReason && !explanationStepSchema.safeParse(step).success,
      )
    )
      return null;
    if (typeof rawReason.reason !== 'string') return null;
    const parsed = explanationStepSchema.safeParse(rawReason);
    if (!parsed.success && Object.hasOwn(reasons, rawReason.reason)) return null;
    if (
      [
        'paymentStrategyNotCreditable',
        'productTypeNotCreditable',
        'categoryNotCreditable',
        'statusExcluded',
      ].includes(rawReason.reason) &&
      typeof rawReason.rejectedValue !== 'string'
    )
      return null;
    if (rawReason.reason === 'underMinimum' && typeof rawReason.minimumHours !== 'number')
      return null;
    const label =
      rawReason.reason === 'categoryNotCreditable' && rawReason.rejectedValue === 'OTHER'
        ? 'Equipment'
        : rawReason.reason === 'productTypeNotCreditable' && rawReason.rejectedValue === 'CREDIT'
          ? 'Discount product'
          : rawReason.reason === 'statusExcluded' && rawReason.rejectedValue === 'PENDING'
            ? 'Pending status'
            : Object.hasOwn(reasons, rawReason.reason)
              ? reasons[rawReason.reason]!
              : 'Not credited';
    return { kind: 'reason' as const, label };
  }
  const parsed = line.steps.map((step) => explanationStepSchema.safeParse(step));
  if (parsed.some((step) => !step.success)) return null;
  const steps = parsed.flatMap((step) => (step.success ? [step.data] : []));
  const price = steps.find((step) => step.kind === 'price');
  const rounding = steps.find((step) => step.kind === 'rounding');
  const period = steps.find((step) => step.kind === 'billingPeriod');
  const proration = steps.find((step) => step.kind === 'proration');
  if (
    !line.credited ||
    !price ||
    !rounding ||
    !period ||
    !proration ||
    !steps.some((step) => step.kind === 'outageWindow') ||
    !steps.some((step) => step.kind === 'serviceOverlap')
  )
    return null;
  const chips = [
    rounding.roundedUp ? 'Rounded up to whole days' : null,
    steps.some((step) => step.kind === 'cap') ? 'Capped at 100%' : null,
    price.source === 'customPrice' ? 'Custom price' : null,
    price.source === 'discountedPrice' ? 'Discounted price' : null,
  ].filter((chip): chip is string => chip !== null);
  return {
    kind: 'formula' as const,
    price: proration.monthlyPriceCents,
    days: proration.creditedDays,
    hours: rounding.affectedHours,
    period: proration.periodDays,
    uncapped: steps.find((step) => step.kind === 'cap')?.uncappedCents,
    chips,
  };
}
