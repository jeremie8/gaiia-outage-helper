import { Badge, Button, Card } from '../../ui/index.js';
import type { ApproveResponse, IncidentContext } from '@oca/shared';

type Props = {
  response: ApproveResponse;
  context: IncidentContext;
  pending: boolean;
  onRetry: () => void;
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

export function ApprovalResult({ response, context, pending, onRetry }: Props) {
  const failed = response.notes.some((note) => note.status === 'failed');
  return (
    <section aria-label="Approval results">
      <Card title="Approval results">
        <div className="space-y-4 p-5">
          <p>Approval complete: {response.runRef}.</p>
          <ul className="divide-y divide-border">
            {response.notes.map((note) => (
              <li className="flex flex-wrap items-center gap-2 py-2" key={note.accountId}>
                {context.accounts.find((account) => account.id === note.accountId)?.displayName ??
                  note.accountId}
                <Badge
                  variant={
                    note.status === 'created'
                      ? 'success'
                      : note.status === 'failed'
                        ? 'danger'
                        : 'neutral'
                  }
                >
                  {note.status === 'already-existed'
                    ? 'Note already there (not duplicated)'
                    : note.status === 'created'
                      ? 'Note added'
                      : `Failed: ${note.message ?? 'Unknown error'}`}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="text-sm text-text-muted">
            The CSV is the file billing uses to apply credits.
          </p>
          {!failed && <Button onClick={() => downloadCsv(response)}>Download CSV again</Button>}
          {failed && (
            <>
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
