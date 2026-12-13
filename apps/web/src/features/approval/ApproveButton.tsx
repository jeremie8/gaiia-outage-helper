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
import { visualExplanation } from '../review/visualExplanation.js';
import { Alert, Badge, Button, Card } from '../../ui/index.js';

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
  const credited = included.filter((account) =>
    Object.values(account.totalsByCurrency).some((cents) => cents > 0),
  );
  const zero = included.filter((account) => !credited.includes(account));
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
          className="approval-dialog m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-border bg-surface p-6 text-text shadow-xl backdrop:bg-black/60"
          ref={dialog}
          aria-labelledby="approve-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!pending) setOpen(false);
          }}
        >
          <style>{`@media (prefers-reduced-motion: no-preference) { .approval-dialog[open] { animation: approval-in 180ms ease-out; } .approval-dialog[open]::backdrop { animation: backdrop-in 180ms ease-out; } @keyframes approval-in { from { opacity: 0; transform: scale(.96); } to { opacity: 1; transform: scale(1); } } @keyframes backdrop-in { from { opacity: 0; } to { opacity: 1; } } }`}</style>
          <h3 className="mb-4 text-xl font-bold" id="approve-title">
            Confirm approval
          </h3>
          <div className="space-y-2 rounded-lg bg-surface-muted p-4 text-sm">
            <p>
              <strong>{credited.length} accounts get a credit.</strong> For each, a note is added to
              the account in gaiia with the amount and a reference, and a row for each plan with a
              nonzero credit is added to the CSV.
            </p>
            {zero.length > 0 && (
              <div>
                <p>
                  <strong>{zero.length} included accounts are owed $0</strong>. Nothing is written
                  for them.
                </p>
                <ul>
                  {zero.map((account) => (
                    <li key={account.accountId}>
                      {context.accounts.find((item) => item.id === account.accountId)
                        ?.displayName ?? account.accountId}
                      {account.lines.map((line) => {
                        const visual = visualExplanation(line);
                        return visual?.kind === 'reason' ? (
                          <Badge key={line.subscriptionId}>{visual.label}</Badge>
                        ) : (
                          <Badge key={line.subscriptionId}>
                            {visual?.kind === 'formula' && visual.price === 0
                              ? 'Zero price'
                              : 'No credit'}
                          </Badge>
                        );
                      })}
                      {account.lines.length === 0 && <Badge>No subscriptions</Badge>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {accounts.length > included.length && (
              <p>
                <strong>{accounts.length - included.length} accounts excluded</strong> by you.
                Nothing is written for them.
              </p>
            )}
            <p>
              Totals:{' '}
              {Object.entries(totals)
                .map(([currency, cents]) => `${currency} ${formatMoney(cents, currency)}`)
                .join(', ')}
            </p>
            <p className="text-text-muted">
              gaiia's API can't apply credits directly. Billing applies them from the CSV; the note
              tells support the credit is on its way.
            </p>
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
