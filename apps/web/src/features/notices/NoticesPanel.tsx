import { Fragment, useState } from 'react';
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
  const [copyStatus, setCopyStatus] = useState('');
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
      setCopyStatus(`Copied {${name}}`);
      window.setTimeout(() => setCopyStatus(''), 2000);
    } catch {
      setCopyStatus('Copy failed — select and copy the text');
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
          <div>
            <h3 className="font-semibold">Placeholders</h3>
            <p role="status" className="text-sm text-text-muted">
              {copyStatus}
            </p>
            <div className="space-y-2">
              {NOTICE_PLACEHOLDERS.map(({ name, description }, i) => (
                <div key={name}>
                  <button
                    type="button"
                    title={description}
                    className="text-sm text-accent hover:underline"
                    onClick={() => void copy(name)}
                  >{`{${name}}`}</button>
                  <p className="break-words text-xs text-text-muted">{values[i] ?? '—'}</p>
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
                  const editing = Boolean(overrides[notice.accountId]);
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
                              : notice.body
                                  .replace(/^Hello [^\n:]+[:,]\s*/i, '')
                                  .replace(/\n/g, ' ')
                                  .trim()}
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
                              <div className="space-y-3">
                                <p className="text-text-muted">
                                  {notice.channel === 'email'
                                    ? customer?.primaryContact?.email
                                    : customer?.primaryContact?.mobilePhone}
                                </p>
                                <Button
                                  onClick={() =>
                                    setOverrides((current) => {
                                      const next = { ...current };
                                      if (editing) delete next[notice.accountId];
                                      else next[notice.accountId] = notice;
                                      return next;
                                    })
                                  }
                                >
                                  {editing ? 'Use template' : 'Edit for this customer'}
                                </Button>
                                {editing && (
                                  <p className="text-xs text-text-muted">
                                    Review this custom wording if the incident or credit changes.
                                  </p>
                                )}
                                {editing ? (
                                  <div className="space-y-2">
                                    {notice.channel === 'email' && (
                                      <label className="block text-sm">
                                        Subject
                                        <input
                                          className={field}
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
                                    <label className="block text-sm">
                                      Message
                                      <textarea
                                        className={field}
                                        rows={4}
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
