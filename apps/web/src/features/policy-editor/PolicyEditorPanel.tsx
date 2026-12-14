import { useEffect, useId, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  creditPolicySchema,
  noBillingPeriodFallbackSchema,
  paymentStrategyEnum,
  productCategoryTypeEnum,
  productTypeEnum,
  subscriptionStatusEnum,
  type CreditPolicy,
} from '@oca/shared';
import { clearPolicy, getPolicySettings, policyKey, savePolicy } from '../../api/client.js';
import { Alert, Badge, Button } from '../../ui/index.js';
import { Popover } from '../../ui/Popover.js';

const inputClass = 'rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text';
const labels: Record<string, string> = {
  RECURRING: 'Recurring',
  ONE_TIME: 'One-time',
  PREPAID: 'Prepaid',
  DEBIT: 'Charge',
  DISCOUNT: 'Discount',
  FEE: 'Fee',
  INTERNET_PLAN: 'Internet plan',
  MOBILE_PLAN: 'Mobile plan',
  MOBILE_ADD_ON: 'Mobile add-on',
  VOICE_PLAN: 'Voice plan',
  TV_PLAN: 'TV plan',
  TV_ADD_ON: 'TV add-on',
  OTHER: 'Other',
  ACTIVE: 'Active',
  PENDING: 'Pending',
  SUSPENDED: 'Suspended',
  CANCELLED: 'Cancelled',
};
type ListKey =
  | 'creditablePaymentStrategies'
  | 'creditableProductTypes'
  | 'creditableCategoryTypes'
  | 'excludedStatuses';

function Help({ text }: { text: string }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      <span tabIndex={0} aria-label="More information" aria-describedby={visible ? id : undefined}>
        ⓘ
      </span>
      {visible && (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full left-0 z-50 w-72 rounded border border-border bg-surface p-3 text-xs font-normal text-text shadow-lg"
        >
          {text}
        </span>
      )}
    </span>
  );
}

export function PolicySettings({ id, source }: { id?: string; source?: string }) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [draft, setDraft] = useState<CreditPolicy | null>(null);
  const [hours, setHours] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(
      () => {
        setOpen(false);
        setClosing(false);
      },
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 150,
    );
    return () => window.clearTimeout(timer);
  }, [closing]);
  async function begin() {
    setError('');
    try {
      const data = await client.fetchQuery({
        queryKey: policyKey(id),
        queryFn: () => getPolicySettings(id),
      });
      setDraft(data.policy);
      setHours(String(data.policy.minimumOutageHours));
      setOpen(true);
    } catch {
      setError('Could not load policy. Please try again.');
    }
  }
  async function persist(reset: boolean) {
    if (!draft) return;
    const parsed = creditPolicySchema.safeParse({
      ...draft,
      minimumOutageHours: hours.trim() === '' ? NaN : Number(hours),
    });
    if (!reset && !parsed.success) {
      setError('Enter a valid non-negative number of hours.');
      return;
    }
    setPending(true);
    setError('');
    try {
      const saved = reset ? await clearPolicy(id) : await savePolicy(parsed.data!, id);
      client.setQueryData(policyKey(id), saved);
      await client.invalidateQueries({ queryKey: ['policy'] }, { throwOnError: true });
      setClosing(true);
    } catch {
      setError('Could not save policy. Please try again.');
    } finally {
      setPending(false);
    }
  }
  function group(label: string, description: string, key: ListKey, options: readonly string[]) {
    if (!draft) return null;
    const selected: readonly string[] = draft[key];
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold">
          {label} <Help text={description} />
        </legend>
        <div className="flex flex-wrap gap-2">
          {options.map((value) => (
            <label
              key={value}
              className={`cursor-pointer rounded-full border px-3 py-1 text-sm focus-within:outline-2 focus-within:outline-accent ${selected.includes(value) ? 'border-accent bg-accent/10' : 'border-border'}`}
            >
              <input
                className="sr-only"
                type="checkbox"
                checked={selected.includes(value)}
                onChange={() => {
                  const values = selected.includes(value)
                    ? selected.filter((item) => item !== value)
                    : [...selected, value];
                  const parsed = creditPolicySchema.safeParse({ ...draft, [key]: values });
                  if (parsed.success) setDraft(parsed.data);
                }}
              />
              {labels[value] ?? value.toLowerCase().replaceAll('_', ' ')}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  const scope = id ? 'Credit policy for this incident' : 'Credit policy for all incidents';
  return (
    <>
      <Popover details={scope}>
        <button
          type="button"
          aria-label={scope}
          className="rounded p-1 text-lg focus-visible:outline-2 focus-visible:outline-accent"
          onClick={() => void begin()}
        >
          ⚙
        </button>
      </Popover>
      {id && source === 'incident' && <Badge variant="info">Custom policy</Badge>}
      {!open && error && <Alert variant="danger">{error}</Alert>}
      {open && draft && (
        <dialog
          ref={dialog}
          aria-labelledby="policy-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!pending) setClosing(true);
          }}
          className={`approval-dialog ${closing ? 'closing' : ''} fixed inset-0 z-40 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-card border border-border bg-surface p-6 text-text shadow-xl backdrop:bg-black/60`}
        >
          <h2 id="policy-title" className="text-xl font-bold">
            Credit policy
          </h2>
          <p className="mt-1 text-sm text-text-muted">
            {id
              ? source === 'incident'
                ? 'This incident uses its own policy.'
                : 'This incident uses the default policy.'
              : 'Default policy for all incidents.'}
          </p>
          <div className="mt-5 space-y-5">
            <section className="space-y-4">
              <h3 className="font-bold">Who qualifies</h3>
              <label className="block text-sm font-semibold">
                Minimum affected time{' '}
                <Help text="Subscriptions affected for less than this receive no credit; for example, 3 hours does not meet a 4 hour minimum." />
                <div>
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    step="any"
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                  />{' '}
                  <span>hours</span>
                </div>
              </label>
              {group(
                'Payment types',
                'Only selected payment types qualify; for example, recurring plans can qualify.',
                'creditablePaymentStrategies',
                paymentStrategyEnum.options,
              )}
              {group(
                'Charge types',
                'Only selected charge types qualify; for example, discounts can be excluded.',
                'creditableProductTypes',
                productTypeEnum.options,
              )}
              {group(
                'Service categories',
                'Only selected service categories qualify; for example, internet plans can qualify.',
                'creditableCategoryTypes',
                productCategoryTypeEnum.options,
              )}
              {group(
                'Excluded statuses',
                'Subscriptions with selected statuses do not qualify; for example, pending subscriptions can be excluded.',
                'excludedStatuses',
                subscriptionStatusEnum.options,
              )}
            </section>
            <section className="space-y-4">
              <h3 className="font-bold">How much</h3>
              {(
                [
                  [
                    'roundUpToWholeDays',
                    'Round up affected time',
                    'Round affected time up to whole days; for example, 25 hours becomes 2 days.',
                  ],
                  [
                    'capAtOneBillingPeriod',
                    'Cap at one billing period',
                    'Limit credit to one monthly price; for example, a long outage cannot exceed $50 on a $50 plan.',
                  ],
                ] as const
              ).map(([key, label, help]) => (
                <div key={key} className="flex items-center gap-2">
                  <label
                    className={`cursor-pointer rounded-full border px-3 py-1 text-sm focus-within:outline-2 focus-within:outline-accent ${draft[key] ? 'border-accent bg-accent/10' : 'border-border'}`}
                  >
                    <input
                      className="sr-only"
                      type="checkbox"
                      checked={draft[key]}
                      onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
                    />
                    {label}
                  </label>
                  <Help text={help} />
                </div>
              ))}
              <label className="block text-sm font-semibold">
                Missing billing period{' '}
                <Help text="Choose the period when an account has no billing day; for example, use the calendar month of the outage." />
                <div>
                  <select
                    className={inputClass}
                    value={draft.noBillingPeriodFallback}
                    onChange={(e) => {
                      const parsed = noBillingPeriodFallbackSchema.safeParse(e.target.value);
                      if (parsed.success)
                        setDraft({ ...draft, noBillingPeriodFallback: parsed.data });
                    }}
                  >
                    <option value="calendarMonth">Calendar month</option>
                    <option value="fixed30Days">Fixed 30 days</option>
                  </select>
                </div>
              </label>
            </section>
            <section className="space-y-4">
              <h3 className="font-bold">Notices</h3>
              <label className="block text-sm font-semibold">
                Required contact subscription{' '}
                <Help text="Require the contact to subscribe to this notice type; for example, account-updates limits notices to subscribers." />
                <div>
                  <input
                    className={inputClass}
                    value={draft.noticeRequiredContactSubscription ?? ''}
                    placeholder="None"
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        noticeRequiredContactSubscription: e.target.value || null,
                      })
                    }
                  />
                </div>
              </label>
            </section>
          </div>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={pending || closing}
              onClick={() => void persist(false)}
            >
              Save
            </Button>
            <Button disabled={pending || closing} onClick={() => void persist(true)}>
              {id ? 'Use default policy' : 'Reset to ISP policy'}
            </Button>
            <Button disabled={pending || closing} onClick={() => setClosing(true)}>
              Cancel
            </Button>
          </div>
        </dialog>
      )}
    </>
  );
}
