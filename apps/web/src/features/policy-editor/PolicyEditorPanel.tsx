import { useState } from 'react';
import {
  creditPolicySchema,
  noBillingPeriodFallbackSchema,
  paymentStrategyEnum,
  productCategoryTypeEnum,
  productTypeEnum,
  subscriptionStatusEnum,
  type CreditPolicy,
} from '@oca/shared';
import { Badge, Button, Card } from '../../ui/index.js';

const inputClass =
  'rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text focus-visible:outline-2 focus-visible:outline-accent';

type ListKey =
  | 'creditablePaymentStrategies'
  | 'creditableProductTypes'
  | 'creditableCategoryTypes'
  | 'excludedStatuses';

function samePolicy(a: CreditPolicy, b: CreditPolicy) {
  return (Object.keys(a) as (keyof CreditPolicy)[]).every((key) => {
    const left = a[key];
    const right = b[key];
    return Array.isArray(left) && Array.isArray(right)
      ? left.length === right.length && left.every((value) => right.includes(value))
      : left === right;
  });
}

export function PolicyEditorPanel({
  policy,
  basePolicy,
  onChange,
}: {
  policy: CreditPolicy;
  basePolicy: CreditPolicy;
  onChange: (policy: CreditPolicy) => void;
}) {
  const [open, setOpen] = useState(false);
  const [hours, setHours] = useState(String(policy.minimumOutageHours));
  const [error, setError] = useState('');

  function update(candidate: CreditPolicy) {
    const parsed = creditPolicySchema.safeParse(candidate);
    if (parsed.success) onChange(parsed.data);
    else setError('Enter hours from 0 to 168 in half-hour increments.');
  }

  function group(label: string, key: ListKey, options: readonly string[]) {
    const selected: readonly string[] = policy[key];
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">{label}</legend>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {options.map((value) => (
            <label key={value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={selected.includes(value)}
                onChange={() => {
                  const values = selected.includes(value)
                    ? selected.filter((item) => item !== value)
                    : [...selected, value];
                  const candidate = creditPolicySchema.safeParse({ ...policy, [key]: values });
                  if (candidate.success) onChange(candidate.data);
                }}
              />
              {value}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <button
          type="button"
          className="flex items-center gap-2 rounded font-semibold focus-visible:outline-2 focus-visible:outline-accent"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span aria-hidden="true">{open ? '▾' : '▸'}</span> Credit policy
        </button>
        <div className="flex items-center gap-2">
          {!samePolicy(policy, basePolicy) && <Badge variant="info">Modified</Badge>}
          <Button
            type="button"
            onClick={() => {
              setHours(String(basePolicy.minimumOutageHours));
              setError('');
              onChange(basePolicy);
            }}
          >
            Reset to ISP policy
          </Button>
        </div>
      </div>
      {open && (
        <div className="space-y-5 border-t border-border px-5 py-4">
          <div className="space-y-1">
            <label htmlFor="minimum-outage-hours" className="block text-sm font-semibold">
              Minimum outage hours per subscription's affected time
            </label>
            <input
              id="minimum-outage-hours"
              className={inputClass}
              type="number"
              min="0"
              max="168"
              step="0.5"
              value={hours}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'minimum-outage-error' : undefined}
              onChange={(event) => {
                const value = event.target.value;
                setHours(value);
                const number = value.trim() === '' ? NaN : Number(value);
                if (
                  !Number.isFinite(number) ||
                  number < 0 ||
                  number > 168 ||
                  !Number.isInteger(number * 2)
                ) {
                  setError('Enter hours from 0 to 168 in half-hour increments.');
                } else {
                  setError('');
                  update({ ...policy, minimumOutageHours: number });
                }
              }}
            />
            {error && (
              <p id="minimum-outage-error" className="text-sm text-danger-foreground" role="alert">
                {error}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={policy.roundUpToWholeDays}
                onChange={(event) =>
                  update({ ...policy, roundUpToWholeDays: event.target.checked })
                }
              />
              Round up to whole days
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={policy.capAtOneBillingPeriod}
                onChange={(event) =>
                  update({ ...policy, capAtOneBillingPeriod: event.target.checked })
                }
              />
              Cap at one billing period
            </label>
          </div>
          {group(
            'Creditable payment strategies',
            'creditablePaymentStrategies',
            paymentStrategyEnum.options,
          )}
          {group('Creditable product types', 'creditableProductTypes', productTypeEnum.options)}
          {group(
            'Creditable category types',
            'creditableCategoryTypes',
            productCategoryTypeEnum.options,
          )}
          {group(
            'Excluded subscription statuses',
            'excludedStatuses',
            subscriptionStatusEnum.options,
          )}
          <div className="flex flex-wrap gap-5">
            <label className="space-y-1 text-sm font-semibold">
              <span className="block">No billing period fallback</span>
              <select
                className={inputClass}
                value={policy.noBillingPeriodFallback}
                onChange={(event) => {
                  const parsed = noBillingPeriodFallbackSchema.safeParse(event.target.value);
                  if (parsed.success) update({ ...policy, noBillingPeriodFallback: parsed.data });
                }}
              >
                <option value="calendarMonth">Calendar month</option>
                <option value="fixed30Days">Fixed 30 days</option>
              </select>
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span className="block">Required contact subscription (empty = none)</span>
              <input
                className={inputClass}
                type="text"
                value={policy.noticeRequiredContactSubscription ?? ''}
                onChange={(event) =>
                  update({
                    ...policy,
                    noticeRequiredContactSubscription: event.target.value || null,
                  })
                }
              />
            </label>
          </div>
          <p className="text-sm text-text-muted">
            Changes apply only to this review and are not saved to the ISP policy.
          </p>
        </div>
      )}
    </Card>
  );
}
