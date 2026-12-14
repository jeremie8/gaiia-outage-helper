import { useRef } from 'react';
import { DEFAULT_NOTICE_TEMPLATES, NOTICE_PLACEHOLDERS } from '@oca/core';
import type { IncidentContextResponse, Notice, NoticeTemplates } from '@oca/shared';
import { Badge, Button, Card } from '../../ui/index.js';
import { Popover } from '../../ui/Popover.js';

type Props = {
  context: IncidentContextResponse;
  notices: Notice[];
  templates: NoticeTemplates;
  setTemplates: (templates: NoticeTemplates) => void;
  overrides: Record<string, Notice>;
  setOverrides: React.Dispatch<React.SetStateAction<Record<string, Notice>>>;
};
const field = 'w-full rounded-lg border border-border bg-surface p-2 text-sm';
export function NoticesPanel({
  context,
  notices,
  templates,
  setTemplates,
  overrides,
  setOverrides,
}: Props) {
  const active = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  function insert(name: string) {
    const element = active.current;
    if (!element) return;
    const start = element.selectionStart ?? element.value.length;
    const end = element.selectionEnd ?? start;
    const value = element.value.slice(0, start) + `{${name}}` + element.value.slice(end);
    if (element.name === 'subject')
      setTemplates({ ...templates, email: { ...templates.email, subject: value } });
    else if (element.name === 'email')
      setTemplates({ ...templates, email: { ...templates.email, body: value } });
    else setTemplates({ ...templates, sms: { body: value } });
    requestAnimationFrame(() =>
      element.setSelectionRange(start + name.length + 2, start + name.length + 2),
    );
    element.focus();
  }
  const editable = notices.filter((notice) => notice.channel !== 'skipped');
  const skipped = notices.filter((notice) => notice.channel === 'skipped');
  return (
    <div className="space-y-4">
      <Card
        title={
          <>
            Customer notice templates{' '}
            <Popover details="Notices are previews; nothing is sent.">ⓘ</Popover>
          </>
        }
        actions={
          <button
            className="text-sm text-accent hover:underline"
            onClick={() => setTemplates(DEFAULT_NOTICE_TEMPLATES)}
          >
            Reset to default wording
          </button>
        }
      >
        <div className="space-y-4 p-5">
          <p className="text-sm text-text-muted">Choose a field, then insert a placeholder.</p>
          <div className="flex flex-wrap gap-2">
            {NOTICE_PLACEHOLDERS.map(({ name, description }) => (
              <button
                type="button"
                key={name}
                title={description}
                className="rounded-md bg-surface-muted px-2 py-1 text-xs"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => insert(name)}
              >{`{${name}}`}</button>
            ))}
          </div>
          <label className="block text-sm font-semibold">
            Email subject
            <input
              name="subject"
              className={field}
              value={templates.email.subject}
              onFocus={(e) => {
                active.current = e.currentTarget;
              }}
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
              name="email"
              className={field}
              rows={5}
              value={templates.email.body}
              onFocus={(e) => {
                active.current = e.currentTarget;
              }}
              onChange={(e) =>
                setTemplates({ ...templates, email: { ...templates.email, body: e.target.value } })
              }
            />
          </label>
          <label className="block text-sm font-semibold">
            SMS body
            <textarea
              name="sms"
              className={field}
              rows={3}
              value={templates.sms.body}
              onFocus={(e) => {
                active.current = e.currentTarget;
              }}
              onChange={(e) => setTemplates({ ...templates, sms: { body: e.target.value } })}
            />
            <span className="block text-right font-normal text-text-muted">
              {templates.sms.body.length} / 160 characters
            </span>
          </label>
        </div>
      </Card>
      <h2 className="text-lg font-semibold">Customer previews</h2>
      {editable.length === 0 && <p className="text-sm text-text-muted">No customers to notify.</p>}
      {editable.map((notice) => {
        const account = context.accounts.find((item) => item.id === notice.accountId);
        const editing = Boolean(overrides[notice.accountId]);
        return (
          <Card key={notice.accountId}>
            <details className="p-4">
              <summary className="cursor-pointer space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong>
                    {account?.displayName ?? notice.accountId}{' '}
                    {account && `(#${account.readableId})`}
                  </strong>
                  <Badge variant={notice.channel === 'email' ? 'info' : 'success'}>
                    {notice.channel === 'email' ? 'Email' : 'SMS'}
                  </Badge>
                  <span className="text-sm text-text-muted">
                    {notice.channel === 'email'
                      ? account?.primaryContact?.email
                      : account?.primaryContact?.mobilePhone}
                  </span>
                </div>
                <p className="truncate text-sm text-text-muted">{notice.body.split('\n')[0]}</p>
              </summary>
              <div className="space-y-3 pt-3">
                <Button
                  className="ml-auto"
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
                              [notice.accountId]: { ...notice, subject: e.target.value },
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
                  <div className="whitespace-pre-wrap text-sm">
                    {notice.channel === 'email' && (
                      <p className="mb-2 font-semibold">Subject: {notice.subject}</p>
                    )}
                    <p>{notice.body}</p>
                  </div>
                )}
              </div>
            </details>
          </Card>
        );
      })}
      {skipped.length > 0 && (
        <div className="text-sm text-text-muted">
          <strong>Skipped:</strong>{' '}
          {skipped
            .map(
              (notice) =>
                `${context.accounts.find((a) => a.id === notice.accountId)?.displayName ?? notice.accountId} (#${context.accounts.find((a) => a.id === notice.accountId)?.readableId ?? notice.accountId}) (${notice.channel === 'skipped' && notice.skipReason === 'opted-out' ? 'Opted out' : 'No contact point'})`,
            )
            .join(', ')}
        </div>
      )}
    </div>
  );
}
