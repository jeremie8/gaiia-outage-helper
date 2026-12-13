import { useEffect, useRef, useState } from 'react';
import type {
  AccountCredit,
  ApproveRequest,
  ApproveResponse,
  CreditPolicy,
  IncidentContext,
  TotalsByCurrency,
} from '@oca/shared';
import { useQueryClient } from '@tanstack/react-query';
import { approve, getIncidentContext, TotalsMismatchError } from '../../api/client.js';
import { ApprovalResult, downloadCsv } from './ApprovalResult.js';
import { formatMoney } from '../../money.js';

type Props = {
  context: IncidentContext;
  policy: CreditPolicy;
  accounts: AccountCredit[];
  excludedAccountIds: string[];
  totals: TotalsByCurrency;
};

export function ApproveButton({ context, policy, accounts, excludedAccountIds, totals }: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) dialog.current?.showModal();
  }, [open]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [mismatch, setMismatch] = useState(false);
  const [lastRequest, setLastRequest] = useState<ApproveRequest | null>(null);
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

  async function confirm(
    body: ApproveRequest = { policy, excludedAccountIds, expectedTotalsByCurrency: totals },
  ) {
    setPending(true);
    setError('');
    setMismatch(false);
    try {
      const result = await approve(context.incident.id, body);
      setLastRequest(body);
      setResponse(result);
      downloadCsv(result);
      setOpen(false);
    } catch (err) {
      if (err instanceof TotalsMismatchError) {
        setMismatch(true);
        setOpen(false);
      } else setError(err instanceof Error ? err.message : 'Approval failed. Please try again.');
    } finally {
      setPending(false);
    }
  }

  async function reload() {
    setPending(true);
    setError('');
    try {
      const fresh = await getIncidentContext(context.incident.id, true);
      queryClient.setQueryData(['context', context.incident.id], fresh);
      setMismatch(false);
      setResponse(null);
      setOpen(false);
    } catch {
      setError('Could not reload the review. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <button
        disabled={disabled || mismatch}
        onClick={() => {
          setError('');
          setOpen(true);
        }}
      >
        Approve
      </button>
      {response && (
        <ApprovalResult
          response={response}
          context={context}
          pending={pending || mismatch}
          onRetry={() => {
            if (lastRequest) void confirm(lastRequest);
          }}
        />
      )}
      {mismatch && (
        <div role="alert">
          <p>The incident or account data changed since you loaded it.</p>
          <button disabled={pending} onClick={() => void reload()}>
            Reload review
          </button>
        </div>
      )}
      {!open && error && <p role="alert">{error}</p>}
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
