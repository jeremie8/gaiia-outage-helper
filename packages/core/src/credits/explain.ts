import {
  explanationStepSchema,
  type CreditLine,
  type CreditWarning,
  type ExplanationStep,
} from '@oca/shared';

type PriceSource = Step<'price'>['source'];
type PeriodSource = Step<'billingPeriod'>['source'];
import { formatDateTime, formatDay, formatDays, formatHours, formatMoney } from '../format.js';
import { DAY_MS, parseIso } from './time.js';

type Step<Kind extends ExplanationStep['kind']> = Extract<ExplanationStep, { kind: Kind }>;
type NotCreditedStep = Step<'notCredited'>;

function findStep<Kind extends ExplanationStep['kind']>(
  line: CreditLine,
  kind: Kind,
): Step<Kind> | undefined {
  return line.steps.find((step): step is Step<Kind> => step.kind === kind);
}

export function requireStep<Kind extends ExplanationStep['kind']>(
  line: CreditLine,
  kind: Kind,
): Step<Kind> {
  const step = findStep(line, kind);
  if (step === undefined) {
    throw new RangeError(`line ${line.subscriptionId} has no ${kind} step`);
  }
  return step;
}

function required<Value>(line: CreditLine, value: Value | undefined, field: string): Value {
  if (value === undefined) {
    throw new RangeError(`line ${line.subscriptionId} has no ${field} on its notCredited step`);
  }
  return value;
}

const PRICE_SOURCE_NOTE: Record<PriceSource, string> = {
  customPrice: ' (custom price)',
  discountedPrice: ' (discounted price)',
  listPrice: '',
};

const PERIOD_SOURCE_NOTE: Record<PeriodSource, string> = {
  billingPeriodDay: '',
  calendarMonth: ' (calendar month, no billing day set)',
  fixed30Days: ' (fixed 30 days, no billing day set)',
};

const WARNINGS: Record<CreditWarning, string> = {
  customPercentIgnored: 'Custom percent discount ignored: credits use the undiscounted price.',
  missingEndDate: 'No end date — credited for the full outage.',
};

function notCreditedReason(
  { reason, rejectedValue, minimumHours }: NotCreditedStep,
  line: CreditLine,
): string {
  const value = () => required(line, rejectedValue, 'rejectedValue');
  switch (reason) {
    case 'paymentStrategyNotCreditable':
      return `payment strategy ${value()} is excluded by policy`;
    case 'productTypeNotCreditable':
      return `product type ${value()} is excluded by policy`;
    case 'categoryNotCreditable':
      return value() === 'OTHER'
        ? 'equipment (category OTHER) is excluded by policy'
        : `category ${value()} is excluded by policy`;
    case 'statusExcluded':
      return `status ${value()} is excluded by policy`;
    case 'unknownStatus':
      return 'the subscription status is unknown';
    case 'unknownCurrency':
      return 'the currency is unknown';
    case 'notInService':
      return 'not in service during the outage';
    case 'underMinimum':
      return `affected for ${formatHours(line.affectedHours)}, under the ${formatHours(required(line, minimumHours, 'minimumHours'))} minimum`;
  }
}

function priceSentence(line: CreditLine): string {
  const { source, unitPriceCents, quantity, monthlyPriceCents } = requireStep(line, 'price');
  const money = (cents: number) => formatMoney(cents, line.currency);
  const amount =
    quantity === 1
      ? money(monthlyPriceCents)
      : `${quantity} × ${money(unitPriceCents)} = ${money(monthlyPriceCents)}`;
  return `${line.productName} — ${amount}/month${PRICE_SOURCE_NOTE[source]}.`;
}

function outageSentence(line: CreditLine): string {
  const outage = requireStep(line, 'outageWindow');
  const overlap = requireStep(line, 'serviceOverlap');
  const start = parseIso(outage.startedAt);
  const end = parseIso(outage.endedAt);
  const range = outage.provisional
    ? `${formatDateTime(start)} → now, ${formatDateTime(end)} UTC`
    : `${formatDateTime(start)} → ${formatDateTime(end)} UTC`;
  const duration = outage.provisional
    ? `Outage ongoing, ${formatHours(outage.hours)} so far`
    : `Outage ${formatHours(outage.hours)}`;
  if (overlap.wholeWindow) return `${duration} (${range}), in service the whole time.`;

  const bounds: string[] = [];
  if (overlap.serviceStartAt !== null && parseIso(overlap.serviceStartAt) > start) {
    bounds.push(`from ${formatDateTime(parseIso(overlap.serviceStartAt))}`);
  }
  if (overlap.serviceEndAt !== null && parseIso(overlap.serviceEndAt) < end) {
    bounds.push(`until ${formatDateTime(parseIso(overlap.serviceEndAt))}`);
  }
  const affected = `in service for ${formatHours(overlap.affectedHours)}`;
  return bounds.length === 0
    ? `${duration} (${range}), ${affected}.`
    : `${duration} (${range}), ${affected} (${bounds.join(' ')}).`;
}

function creditSentences(line: CreditLine): string[] {
  const rounding = requireStep(line, 'rounding');
  const period = requireStep(line, 'billingPeriod');
  const proration = requireStep(line, 'proration');
  const cap = findStep(line, 'cap');
  const money = (cents: number) => formatMoney(cents, line.currency);

  const hours = formatHours(rounding.affectedHours);
  const wholeDays = Number.isInteger(rounding.creditedDays);
  const roundingSentence =
    rounding.creditedDays > rounding.affectedHours / 24
      ? `${hours} rounds up to ${formatDays(rounding.creditedDays)}.`
      : null;

  const lastDay = formatDay(parseIso(period.periodEnd) - DAY_MS);
  const periodSentence = `Billing period ${formatDay(parseIso(period.periodStart))} → ${lastDay}${PERIOD_SOURCE_NOTE[period.source]} = ${formatDays(period.periodDays)}.`;

  const price = money(proration.monthlyPriceCents);
  const formula = wholeDays
    ? `${price} × ${proration.creditedDays} ÷ ${proration.periodDays}`
    : `${price} × ${hours} ÷ ${formatHours(proration.periodDays * 24)}`;
  const result =
    cap === undefined
      ? `${formula} = ${money(line.creditCents)}.`
      : `${formula} = ${money(cap.uncappedCents)}, capped at one month: ${money(cap.capCents)}.`;

  return [...(roundingSentence ? [roundingSentence] : []), periodSentence, result];
}

function renderLine(line: CreditLine): string {
  const notCredited = findStep(line, 'notCredited');
  const sentences =
    notCredited === undefined
      ? [priceSentence(line), outageSentence(line), ...creditSentences(line)]
      : [
          `${line.productName} — not credited: ${notCreditedReason(notCredited, line)}${
            findStep(line, 'outageWindow')?.provisional === true ? ' (outage ongoing)' : ''
          }.`,
        ];
  const warnings = line.credited
    ? line.warnings.map((warning) =>
        warning === 'missingEndDate' &&
        !line.steps.some((step) => step.kind === 'serviceOverlap' && step.wholeWindow)
          ? 'No end date — service end date unavailable.'
          : WARNINGS[warning],
      )
    : [];
  return [...sentences, ...warnings].join(' ');
}

export function explainLine(line: CreditLine): string {
  try {
    if (
      !Array.isArray(line.steps) ||
      !line.steps.every((step) => explanationStepSchema.safeParse(step).success)
    )
      throw new Error('Invalid steps');
    return renderLine(line);
  } catch {
    return `Credit details unavailable for ${line.productName}.`;
  }
}
