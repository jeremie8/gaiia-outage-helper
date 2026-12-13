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
import { Alert, Button, Card } from '../../ui/index.js';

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
      <div className="sticky top-0 z-10">
        <Card>
          <div className="flex flex-wrap items-center gap-5 p-5">
            <div>
              <p className="text-xs font-semibold uppercase text-text-muted">Totals</p>
              <div className="flex flex-wrap gap-4 text-xl font-bold tabular-nums">
                {Object.entries(totals).length ? (
                  Object.entries(totals).map(([currency, cents]) => (
                    <span key={currency}>
                      {currency} {formatMoney(cents, currency)}
                    </span>
                  ))
                ) : (
                  <span>No credits</span>
                )}
              </div>
            </div>
            <p className="text-sm text-text-muted">
              {included.length} included · {accounts.length - included.length} excluded
            </p>
            <Button
              className="ml-auto"
              variant="primary"
              disabled={disabled || mismatch}
              onClick={() => {
                setError('');
                setOpen(true);
              }}
            >
              Approve
            </Button>
          </div>
        </Card>
      </div>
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
          <Alert variant="warning">
            <p>The incident or account data changed since you loaded it.</p>
            <Button disabled={pending} onClick={() => void reload()}>
              Reload review
            </Button>
          </Alert>
        </div>
      )}
      {!open && error && <Alert variant="danger">{error}</Alert>}
      {open && (
        <dialog
          className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-border bg-surface p-6 text-text shadow-xl backdrop:bg-black/60"
          ref={dialog}
          aria-labelledby="approve-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!pending) setOpen(false);
          }}
        >
          <h3 className="mb-4 text-xl font-bold" id="approve-title">
            Confirm approval
          </h3>
          <div className="space-y-2 rounded-lg bg-surface-muted p-4 text-sm">
            <p>Accounts included: {included.length}</p>
            <p>Accounts excluded: {accounts.length - included.length}</p>
            <p>
              Totals:{' '}
              {Object.entries(totals)
                .map(([currency, cents]) => `${currency} ${formatMoney(cents, currency)}`)
                .join(', ')}
            </p>
            <p>This writes a note on {noteCount} accounts in gaiia.</p>
          </div>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="primary" disabled={pending} onClick={() => void confirm()}>
              Confirm approval
            </Button>
            <Button disabled={pending} onClick={() => setOpen(false)}>
              Cancel
            </Button>
          </div>
        </dialog>
      )}
    </>
  );
}
