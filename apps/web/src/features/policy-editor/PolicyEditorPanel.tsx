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
export const policyValueLabels: Record<string, string> = {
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
  UNKNOWN: 'Unknown',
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
      className="inline"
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
          className="mt-2 block rounded border border-border bg-surface p-3 text-xs font-normal text-text shadow-lg"
        >
          {text}
        </span>
      )}
    </span>
  );
}

export function PolicySettings({
  id,
  source,
  showBadge = true,
}: {
  id?: string;
  source?: string;
  showBadge?: boolean;
}) {
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [draft, setDraft] = useState<CreditPolicy | null>(null);
  const [hours, setHours] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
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
      const saved = reset && id ? await clearPolicy(id) : await savePolicy(parsed.data!, id);
      client.setQueryData(policyKey(id), saved);
      await client.invalidateQueries({ queryKey: ['policy'] }, { throwOnError: true });
      setClosing(true);
    } catch {
      setError('Could not save policy. Please try again.');
    } finally {
      setPending(false);
    }
  }
  function group(
    label: string,
    summary: string,
    description: string,
    key: ListKey,
    options: readonly string[],
  ) {
    if (!draft) return null;
    const selected: readonly string[] = draft[key];
    return (
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">
          {label} <Help text={description} />
        </legend>
        <p className="text-sm text-text-muted">{summary}</p>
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
              {policyValueLabels[value] ?? value.toLowerCase().replaceAll('_', ' ')}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  const scope = id ? 'Credit policy for this incident' : 'Credit policy for all incidents';
  return (
    <>
      {showBadge && id && source === 'incident' && <Badge variant="info">Custom policy</Badge>}
      <Popover details={scope}>
        <button
          type="button"
          aria-label={scope}
          className="cursor-pointer rounded-md border border-border px-3 py-2 text-sm hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          onClick={() => void begin()}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            ⚙
          </span>
        </button>
      </Popover>
      {!open && error && <Alert variant="danger">{error}</Alert>}
      {open && draft && (
        <dialog
          ref={dialog}
          aria-labelledby="policy-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!pending) setClosing(true);
          }}
          onMouseDown={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            backdropPress.current =
              event.target === event.currentTarget &&
              (event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom);
          }}
          onClick={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            const outside =
              event.clientX < rect.left ||
              event.clientX > rect.right ||
              event.clientY < rect.top ||
              event.clientY > rect.bottom;
            if (backdropPress.current && outside && !pending) setClosing(true);
            backdropPress.current = false;
          }}
          className={`approval-dialog ${closing ? 'closing' : ''} fixed inset-0 z-40 m-auto flex max-h-[90vh] w-[calc(100%-2rem)] max-w-2xl flex-col overflow-hidden rounded-card border border-border bg-surface p-0 text-text shadow-xl backdrop:bg-black/60`}
        >
          <header className="shrink-0 border-b border-border px-6 py-4">
            <h2 id="policy-title" className="text-xl font-bold">
              {id ? 'Credit policy' : 'Default credit policy'}
            </h2>
            <p className="mt-1 text-sm text-text-muted">
              {id
                ? source === 'incident'
                  ? 'This incident uses its own policy.'
                  : 'This incident uses the default policy. Change the default with the settings button in the top bar.'
                : 'Applies to every incident without its own policy.'}
            </p>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6" aria-label="Policy settings">
            <div className="space-y-8">
              <section className="space-y-5 rounded-lg border border-border bg-surface-muted p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Who qualifies
                </h3>
                <label className="block space-y-2 text-sm font-medium">
                  Minimum affected time{' '}
                  <Help text="Subscriptions affected for less than this receive no credit; for example, 3 hours does not meet a 4 hour minimum." />
                  <p className="text-sm font-normal text-text-muted">
                    Set the minimum time each subscription must be affected.
                  </p>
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
                  'Choose eligible payment types.',
                  'Only selected payment types qualify; for example, recurring plans can qualify.',
                  'creditablePaymentStrategies',
                  paymentStrategyEnum.options,
                )}
                {group(
                  'Charge types',
                  'Choose eligible charge types.',
                  'Only selected charge types qualify; for example, discounts can be excluded.',
                  'creditableProductTypes',
                  productTypeEnum.options,
                )}
                {group(
                  'Service categories',
                  'Choose eligible service categories.',
                  'Only selected service categories qualify; for example, internet plans can qualify.',
                  'creditableCategoryTypes',
                  productCategoryTypeEnum.options,
                )}
                {group(
                  'Excluded statuses',
                  'Exclude subscriptions with these statuses.',
                  'Subscriptions with selected statuses do not qualify; for example, pending subscriptions can be excluded.',
                  'excludedStatuses',
                  subscriptionStatusEnum.options,
                )}
              </section>
              <section className="space-y-5 rounded-lg border border-border bg-surface-muted p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  How much
                </h3>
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
                    <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                      <input
                        className="size-4 accent-accent"
                        type="checkbox"
                        checked={draft[key]}
                        onChange={(e) => setDraft({ ...draft, [key]: e.target.checked })}
                      />
                      {label}
                    </label>
                    <Help text={help} />
                  </div>
                ))}
                <label className="block space-y-2 text-sm font-medium">
                  Missing billing period{' '}
                  <Help text="Choose the period when an account has no billing day; for example, use the calendar month of the outage." />
                  <p className="text-sm font-normal text-text-muted">
                    Choose a fallback when the billing period is missing.
                  </p>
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
              <section className="space-y-5 rounded-lg border border-border bg-surface-muted p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Notices
                </h3>
                <label className="block space-y-2 text-sm font-medium">
                  Required contact subscription{' '}
                  <Help text="Require the contact to subscribe to this notice type; for example, account-updates limits notices to subscribers." />
                  <p className="text-sm font-normal text-text-muted">
                    Limit notices to contacts subscribed to this type.
                  </p>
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
          </div>
          <footer className="shrink-0 border-t border-border bg-surface px-6 py-4">
            {error && <Alert variant="danger">{error}</Alert>}
            <div className="flex flex-wrap gap-2">
              <Button
                variant="primary"
                disabled={pending || closing}
                onClick={() => void persist(false)}
              >
                Save
              </Button>
              {id && source === 'incident' && (
                <Button disabled={pending || closing} onClick={() => void persist(true)}>
                  Remove custom policy
                </Button>
              )}
              <Button disabled={pending || closing} onClick={() => setClosing(true)}>
                Cancel
              </Button>
            </div>
          </footer>
        </dialog>
      )}
    </>
  );
}
