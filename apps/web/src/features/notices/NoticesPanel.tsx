import { Fragment, useEffect, useRef, useState } from 'react';
import { DEFAULT_NOTICE_TEMPLATES, NOTICE_PLACEHOLDERS, draftNotices } from '@oca/core';
import type { CreditResult, IncidentContextResponse, Notice, NoticeTemplates } from '@oca/shared';
import { Badge, Button, Card, table } from '../../ui/index.js';
import { formatMoney } from '../../money.js';

type Props = {
  context: IncidentContextResponse;
  result: CreditResult;
  notices: Notice[];
  templates: NoticeTemplates;
  setTemplates: (templates: NoticeTemplates) => void;
  overrides: Record<string, Notice>;
  setOverrides: React.Dispatch<React.SetStateAction<Record<string, Notice>>>;
};
const field = 'w-full rounded-lg border border-border bg-surface p-2 text-sm';
export function NoticesPanel({
  context,
  result,
  notices,
  templates,
  setTemplates,
  overrides,
  setOverrides,
}: Props) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const [editingIds, setEditingIds] = useState<string[]>([]);
  const [copied, setCopied] = useState('');
  const [copyError, setCopyError] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);
  const first = notices[0];
  const account = context.accounts.find((item) => item.id === first?.accountId);
  const values = NOTICE_PLACEHOLDERS.map(({ name }) => {
    const example =
      account && first
        ? draftNotices(
            {
              ...context,
              accounts: [
                {
                  ...account,
                  communicationPreferences: { email: true, sms: false },
                  primaryContact: {
                    email: 'example@example.com',
                    mobilePhone: null,
                    communicationTypeSubscriptions: result.policy.noticeRequiredContactSubscription
                      ? [result.policy.noticeRequiredContactSubscription]
                      : [],
                  },
                },
              ],
            },
            {
              ...result,
              accounts: result.accounts.filter((item) => item.accountId === first.accountId),
            },
            {
              email: {
                subject: `{${name}}`,
                body: '',
              },
              sms: { body: '' },
            },
          )[0]
        : undefined;
    return example?.channel === 'email' ? example.subject : '—';
  });
  async function copy(name: string) {
    try {
      await navigator.clipboard.writeText(`{${name}}`);
      window.clearTimeout(copyTimer.current);
      setCopyError(false);
      setCopied(name);
      copyTimer.current = window.setTimeout(() => setCopied(''), 2000);
    } catch {
      window.clearTimeout(copyTimer.current);
      setCopied('');
      setCopyError(true);
    }
  }
  return (
    <div className="space-y-4">
      <Card
        title="Customer notice templates"
        actions={
          <button
            className="text-sm text-accent hover:underline"
            onClick={() => setTemplates(DEFAULT_NOTICE_TEMPLATES)}
          >
            Reset to default wording
          </button>
        }
      >
        <div className="grid gap-5 p-5 md:grid-cols-[minmax(0,1fr)_12rem]">
          <div className="space-y-4">
            <label className="block text-sm font-semibold">
              Email subject
              <input
                className={field}
                value={templates.email.subject}
                onChange={(e) =>
                  setTemplates({
                    ...templates,
                    email: { ...templates.email, subject: e.target.value },
                  })
                }
              />
            </label>
            <label className="block text-sm font-semibold">
              Email body
              <textarea
                className={field}
                rows={5}
                value={templates.email.body}
                onChange={(e) =>
                  setTemplates({
                    ...templates,
                    email: { ...templates.email, body: e.target.value },
                  })
                }
              />
            </label>
            <label className="block text-sm font-semibold">
              SMS body
              <textarea
                className={field}
                rows={3}
                value={templates.sms.body}
                onChange={(e) => setTemplates({ ...templates, sms: { body: e.target.value } })}
              />
              <span className="block text-right font-normal text-text-muted">
                {templates.sms.body.length} / 160 characters
              </span>
            </label>
          </div>
          <div className="border-t border-border/60 pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-5">
            <h3 className="font-semibold">Placeholders</h3>
            <p role="status" className="sr-only">
              {copied && `Copied {${copied}}`}
            </p>
            {copyError && (
              <p role="alert" className="text-sm text-text-muted">
                Copy failed — select and copy the text
              </p>
            )}
            <div className="mt-3 space-y-3">
              {NOTICE_PLACEHOLDERS.map(({ name, description }, i) => (
                <div key={name}>
                  <button
                    type="button"
                    title={description}
                    aria-label={`${copied === name ? 'Copied' : 'Copy'} {${name}}`}
                    className="inline-flex items-center gap-2 rounded-lg bg-surface-muted/60 px-2 py-1 text-left text-xs font-normal hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    onClick={() => void copy(name)}
                  >
                    {`{${name}}`}
                    <svg
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-text-muted"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      {copied === name ? (
                        <path d="m5 12 4 4L19 6" />
                      ) : (
                        <>
                          <rect x="8" y="8" width="11" height="11" rx="2" />
                          <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
                        </>
                      )}
                    </svg>
                  </button>
                  <p className="mt-1 pl-2 break-words text-xs italic text-text-muted/80">
                    {values[i] ?? '—'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>
      <h2 className="text-lg font-semibold">Customer previews</h2>
      {notices.length === 0 ? (
        <p className="text-sm text-text-muted">No customers to notify.</p>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] table-fixed text-sm">
              <colgroup>
                <col className="w-[25%]" />
                <col className="w-[18%]" />
                <col className="w-[15%]" />
                <col className="w-[42%]" />
              </colgroup>
              <thead className={table.head}>
                <tr>
                  <th className={table.cell}>Account</th>
                  <th className={table.cell}>Credit amount</th>
                  <th className={table.cell}>Channel</th>
                  <th className={table.cell}>Message</th>
                </tr>
              </thead>
              <tbody>
                {notices.map((notice) => {
                  const customer = context.accounts.find((item) => item.id === notice.accountId);
                  const credit = result.accounts.find(
                    (item) => item.accountId === notice.accountId,
                  );
                  const editing = editingIds.includes(notice.accountId);
                  const custom = Boolean(overrides[notice.accountId]);
                  const open = expanded.includes(notice.accountId);
                  const amounts: Record<string, number> = {};
                  for (const line of credit?.lines ?? []) {
                    const cents = line.deltaCents ?? line.creditCents;
                    if (cents > 0) amounts[line.currency] = (amounts[line.currency] ?? 0) + cents;
                  }
                  const toggle = () =>
                    setExpanded((current) =>
                      open
                        ? current.filter((id) => id !== notice.accountId)
                        : [...current, notice.accountId],
                    );
                  return (
                    <Fragment key={notice.accountId}>
                      <tr className={`${table.row} cursor-pointer`} onClick={toggle}>
                        <td className={table.cell}>
                          <button
                            className="text-left font-semibold hover:underline"
                            aria-expanded={open}
                            onClick={(event) => {
                              event.stopPropagation();
                              toggle();
                            }}
                          >
                            {customer?.displayName ?? notice.accountId}{' '}
                            {customer && `(#${customer.readableId})`}
                          </button>
                        </td>
                        <td className={table.cell}>
                          {Object.entries(amounts)
                            .map(
                              ([currency, cents]) => `${formatMoney(cents, currency)} ${currency}`,
                            )
                            .join(' + ')}
                        </td>
                        <td className={table.cell}>
                          <Badge
                            variant={
                              notice.channel === 'email'
                                ? 'info'
                                : notice.channel === 'sms'
                                  ? 'success'
                                  : 'neutral'
                            }
                          >
                            {notice.channel === 'email'
                              ? 'Email'
                              : notice.channel === 'sms'
                                ? 'SMS'
                                : notice.skipReason === 'opted-out'
                                  ? 'Opted out'
                                  : 'No contact'}
                          </Badge>
                        </td>
                        <td className={table.cell}>
                          <p className="truncate">
                            {notice.channel === 'skipped'
                              ? ''
                              : notice.body.replace(/\n/g, ' ').trim()}
                          </p>
                        </td>
                      </tr>
                      {open && (
                        <tr className={table.row}>
                          <td colSpan={4} className={`${table.cell} whitespace-normal`}>
                            {notice.channel === 'skipped' ? (
                              <p>
                                {notice.skipReason === 'opted-out'
                                  ? 'Customer opted out.'
                                  : 'No contact point available.'}
                              </p>
                            ) : (
                              <div className="space-y-4 py-1">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <p className="text-sm text-text-muted">
                                    {notice.channel === 'email'
                                      ? customer?.primaryContact?.email
                                      : customer?.primaryContact?.mobilePhone}
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    {custom && (
                                      <Button
                                        onClick={() => {
                                          setOverrides((current) => {
                                            const next = { ...current };
                                            delete next[notice.accountId];
                                            return next;
                                          });
                                          setEditingIds((current) =>
                                            current.filter((id) => id !== notice.accountId),
                                          );
                                        }}
                                      >
                                        <span className="inline-flex items-center gap-2">
                                          <svg
                                            aria-hidden="true"
                                            className="size-4"
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                          >
                                            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                                            <path d="M3 3v5h5" />
                                          </svg>
                                          Reset to template
                                        </span>
                                      </Button>
                                    )}
                                    <Button
                                      variant="primary"
                                      className="border border-transparent"
                                      onClick={() =>
                                        setEditingIds((current) =>
                                          editing
                                            ? current.filter((id) => id !== notice.accountId)
                                            : [...current, notice.accountId],
                                        )
                                      }
                                    >
                                      <span className="inline-flex items-center gap-2">
                                        <svg
                                          aria-hidden="true"
                                          className="size-4"
                                          viewBox="0 0 24 24"
                                          fill="none"
                                          stroke="currentColor"
                                          strokeWidth="2"
                                          strokeLinecap="round"
                                          strokeLinejoin="round"
                                        >
                                          {editing ? (
                                            <path d="m5 12 4 4L19 6" />
                                          ) : (
                                            <>
                                              <path d="M12 20h9" />
                                              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                                            </>
                                          )}
                                        </svg>
                                        {editing ? 'Done' : 'Edit for this customer'}
                                      </span>
                                    </Button>
                                  </div>
                                </div>
                                {editing ? (
                                  <div className="space-y-4">
                                    {notice.channel === 'email' && (
                                      <label className="block space-y-1.5 text-sm font-semibold">
                                        <span className="block">Subject</span>
                                        <input
                                          className={`${field} block font-normal`}
                                          value={notice.subject}
                                          onChange={(e) =>
                                            setOverrides((current) => ({
                                              ...current,
                                              [notice.accountId]: {
                                                ...notice,
                                                subject: e.target.value,
                                              },
                                            }))
                                          }
                                        />
                                      </label>
                                    )}
                                    <label className="block space-y-1.5 text-sm font-semibold">
                                      <span className="block">Message</span>
                                      <textarea
                                        className={`${field} block font-normal`}
                                        rows={6}
                                        maxLength={notice.channel === 'sms' ? 160 : undefined}
                                        value={notice.body}
                                        onChange={(e) =>
                                          setOverrides((current) => ({
                                            ...current,
                                            [notice.accountId]: { ...notice, body: e.target.value },
                                          }))
                                        }
                                      />
                                    </label>
                                  </div>
                                ) : (
                                  <div className="whitespace-pre-wrap">
                                    {notice.channel === 'email' && (
                                      <p className="mb-2 font-semibold">
                                        Subject: {notice.subject}
                                      </p>
                                    )}
                                    <p>{notice.body}</p>
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
