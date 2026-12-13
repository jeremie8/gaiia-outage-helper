import { useEffect, useRef, useState } from 'react';
import type { ApproveResponse, CreditPolicy, IncidentContext, TotalsByCurrency } from '@oca/shared';
import type { computeCredits } from '@oca/core';
import { approve } from '../../api/client.js';
import { formatMoney } from '../../money.js';

type Props = {
  context: IncidentContext;
  policy: CreditPolicy;
  accounts: ReturnType<typeof computeCredits>['accounts'];
  excludedAccountIds: string[];
  totals: TotalsByCurrency;
};

export function ApproveButton({ context, policy, accounts, excludedAccountIds, totals }: Props) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [response, setResponse] = useState<ApproveResponse | null>(null);
  const included = accounts.filter((account) => !excludedAccountIds.includes(account.accountId));
  const noteCount = included.filter((account) =>
    Object.values(account.totalsByCurrency).some((cents) => cents > 0),
  ).length;
  const disabled =
    context.incident.status !== 'RESOLVED' ||
    context.incident.resolvedAt === null ||
    !Object.values(totals).some((cents) => cents > 0) ||
    pending;

  async function confirm() {
    setPending(true);
    setError('');
    try {
      const result = await approve(context.incident.id, {
        policy,
        excludedAccountIds,
        expectedTotalsByCurrency: totals,
      });
      setResponse(result);
      const url = URL.createObjectURL(new Blob([result.csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = result.csvFileName;
      link.click();
      URL.revokeObjectURL(url);
      setOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Approval failed. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        disabled={disabled}
        onClick={() => {
          setError('');
          setOpen(true);
        }}
      >
        Approve
      </button>
      {response && (
        <p>
          Approval complete: {response.runRef}.
          {response.notes.some((note) => note.status === 'failed') &&
            ` ${response.notes.filter((note) => note.status === 'failed').length} notes failed. Approve again to retry them.`}
        </p>
      )}
      {open && (
        <dialog
          ref={dialog}
          aria-labelledby="approve-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!pending) setOpen(false);
          }}
        >
          <h3 id="approve-title">Confirm approval</h3>
          <p>Accounts included: {included.length}</p>
          <p>Accounts excluded: {accounts.length - included.length}</p>
          <p>
            Totals:{' '}
            {Object.entries(totals)
              .map(([currency, cents]) => `${currency} ${formatMoney(cents, currency)}`)
              .join(', ')}
          </p>
          <p>This writes a note on {noteCount} accounts in gaiia.</p>
          {error && <p role="alert">{error}</p>}
          <button disabled={pending} onClick={() => void confirm()}>
            Confirm approval
          </button>
          <button disabled={pending} onClick={() => setOpen(false)}>
            Cancel
          </button>
        </dialog>
      )}
    </>
  );
}
