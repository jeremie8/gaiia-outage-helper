import type { ApproveResponse, IncidentContext } from '@oca/shared';

type Props = {
  response: ApproveResponse;
  context: IncidentContext;
  pending: boolean;
  onRetry: () => void;
};

export function downloadCsv(response: ApproveResponse) {
  const url = URL.createObjectURL(new Blob([response.csv], { type: 'text/csv;charset=utf-8' }));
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
      <p>Approval complete: {response.runRef}.</p>
      <ul>
        {response.notes.map((note) => (
          <li key={note.accountId}>
            {context.accounts.find((account) => account.id === note.accountId)?.displayName ??
              note.accountId}
            :{' '}
            {note.status === 'already-existed'
              ? 'Already existed'
              : note.status === 'created'
                ? 'Created'
                : 'Failed'}
            {note.message && ` — ${note.message}`}
          </li>
        ))}
      </ul>
      <button onClick={() => downloadCsv(response)}>Download CSV again</button>
      {failed && (
        <>
          <p>Retrying is safe: existing notes will not be duplicated.</p>
          <button disabled={pending} onClick={onRetry}>
            Retry failed notes
          </button>
        </>
      )}
    </section>
  );
}
