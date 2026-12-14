import { Badge, Button, Card } from '../../ui/index.js';
import { Popover } from '../../ui/Popover.js';
import type { ApproveResponse, IncidentContext, Notice } from '@oca/shared';

type Props = {
  response: ApproveResponse;
  context: IncidentContext;
  pending: boolean;
  onRetry: () => void;
  notices: Notice[];
};

export function downloadCsv(response: ApproveResponse) {
  const url = URL.createObjectURL(
    new Blob(['\uFEFF', response.csv], { type: 'text/csv;charset=utf-8' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = response.csvFileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function ApprovalResult({ response, context, pending, onRetry, notices }: Props) {
  const failed = response.notes.some((note) => note.status === 'failed');
  return (
    <section aria-label="Approval results">
      <Card title="Approval results">
        <div className="space-y-4 p-5">
          <p>
            {failed ? 'Approval needs attention' : 'Approval complete'}: {response.runRef}.
          </p>
          <ul className="divide-y divide-border">
            {response.notes.map((note) => {
              const account = context.accounts.find((item) => item.id === note.accountId);
              const notice = notices.find((item) => item.accountId === note.accountId);
              const reason =
                notice?.channel !== 'skipped'
                  ? 'No notice provided'
                  : notice.skipReason === 'opted-out'
                    ? 'Opted out'
                    : 'No contact point';
              return (
                <li className="space-y-2 py-3" key={note.accountId}>
                  <strong>
                    {account?.displayName ?? note.accountId} {account && `(#${account.readableId})`}
                  </strong>
                  <div>
                    <Badge variant={note.status === 'failed' ? 'danger' : 'success'}>
                      {note.status === 'failed' ? '✕' : '✓'} 1. Account credited
                    </Badge>{' '}
                    <Popover details="Recorded as a note on the account in gaiia; billing applies the credit from the CSV.">
                      ⓘ
                    </Popover>
                    {note.status === 'failed' && (
                      <span> Failed: {note.message ?? 'Unknown error'}</span>
                    )}
                  </div>
                  <div>
                    <Badge
                      variant={
                        note.status === 'failed' || note.notice === 'none' ? 'neutral' : 'success'
                      }
                    >
                      {note.status === 'failed'
                        ? '○ 2. Not done'
                        : note.status === 'already-existed'
                          ? '✓ 2. Existing note; notice unknown'
                          : note.notice === 'none'
                            ? `○ 2. No notice: ${reason}`
                            : `✓ 2. ${note.notice === 'email' ? 'Email' : 'SMS'} sent`}
                    </Badge>{' '}
                    <Popover details="Saved in the account note; this demo doesn't send messages.">
                      ⓘ
                    </Popover>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="text-sm text-text-muted">
            The CSV is the file billing uses to apply credits.
          </p>
          {!failed && <Button onClick={() => downloadCsv(response)}>Download CSV again</Button>}
          {failed && (
            <>
              <p className="text-sm text-text-muted">Retry the failed notes to get the CSV.</p>
              <p className="text-sm text-text-muted">
                Retrying is safe: existing notes will not be duplicated.
              </p>
              <Button disabled={pending} onClick={onRetry}>
                Retry failed notes
              </Button>
            </>
          )}
        </div>
      </Card>
    </section>
  );
}
