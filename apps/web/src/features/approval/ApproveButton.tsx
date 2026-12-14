import { useEffect, useRef, useState } from 'react';
import type {
  AccountCredit,
  ApproveRequest,
  ApproveResponse,
  CreditPolicy,
  IncidentContext,
  TotalsByCurrency,
  Notice,
} from '@oca/shared';
import { useQueryClient } from '@tanstack/react-query';
import { approve, getIncidentContext, TotalsMismatchError } from '../../api/client.js';
import { ApprovalResult, downloadCsv } from './ApprovalResult.js';
import { formatMoney } from '../../money.js';
import { isAlreadyCredited } from '../review/ReviewTable.js';
import { visualExplanation } from '../review/visualExplanation.js';
import { Alert, Badge, Button, Card } from '../../ui/index.js';

type Props = {
  context: IncidentContext;
  policy: CreditPolicy;
  accounts: AccountCredit[];
  excludedAccountIds: string[];
  totals: TotalsByCurrency;
  notices?: Notice[];
  showAction?: boolean;
  showSummary?: boolean;
  children?: React.ReactNode;
  summaryAction?: React.ReactNode;
};

export function ApproveButton({
  context,
  policy,
  accounts,
  excludedAccountIds,
  totals,
  notices = [],
  showAction = true,
  showSummary = true,
  children,
  summaryAction,
}: Props) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (!closing) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(
      () => {
        setOpen(false);
        setClosing(false);
      },
      reduced ? 0 : 150,
    );
    return () => window.clearTimeout(timer);
  }, [closing]);
  function closeDialog() {
    if (open) setClosing(true);
  }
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
  const alreadyCredited = included.filter(isAlreadyCredited);
  const zero = included.filter(
    (account) => !credited.includes(account) && !alreadyCredited.includes(account),
  );
  const delivered = notices.filter((notice) =>
    credited.some((account) => account.accountId === notice.accountId),
  );
  const emails = delivered.filter((notice) => notice.channel === 'email').length;
  const sms = delivered.filter((notice) => notice.channel === 'sms').length;
  const disabled =
    context.incident.status !== 'RESOLVED' ||
    context.incident.resolvedAt === null ||
    !Object.values(totals).some((cents) => cents > 0) ||
    pending;

  async function confirm(
    body: ApproveRequest = {
      policy,
      excludedAccountIds,
      expectedTotalsByCurrency: totals,
      notices,
    },
  ) {
    setPending(true);
    setError('');
    setMismatch(false);
    try {
      const result = await approve(context.incident.id, body);
      setLastRequest(body);
      setResponse(result);
      if (result.notes.every((note) => note.status !== 'failed')) {
        void queryClient.invalidateQueries({ queryKey: ['context', context.incident.id] });
        downloadCsv(result);
      }
      closeDialog();
    } catch (err) {
      if (err instanceof TotalsMismatchError) {
        setMismatch(true);
        closeDialog();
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
      closeDialog();
    } catch {
      setError('Could not reload the review. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      {(showSummary || showAction) && (
        <div>
          <Card>
            <div className="flex flex-wrap items-center gap-5 p-5">
              {showSummary && (
                <>
                  <div>
                    <p className="text-xs font-semibold text-text-muted">Total credit</p>
                    <div className="flex flex-wrap gap-4">
                      {Object.entries(totals).length ? (
                        Object.entries(totals).map(([currency, cents]) => (
                          <div key={currency}>
                            {Object.keys(totals).length > 1 && (
                              <p className="text-xs text-text-muted">{currency}</p>
                            )}
                            <p className="text-2xl font-bold tabular-nums">
                              {formatMoney(cents, currency)}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="text-2xl font-bold">No credits</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <div>
                      <p className="text-xs text-text-muted">Credited</p>
                      <p className="font-semibold tabular-nums">{credited.length}</p>
                    </div>
                    <div className="border-l border-border pl-4">
                      <p className="text-xs text-text-muted">Already credited</p>
                      <p className="font-semibold tabular-nums">{alreadyCredited.length}</p>
                    </div>
                    <div className="border-l border-border pl-4">
                      <p className="text-xs text-text-muted">No credit owed</p>
                      <p className="font-semibold tabular-nums">{zero.length}</p>
                    </div>
                    <div className="border-l border-border pl-4">
                      <p className="text-xs text-text-muted">Excluded (by you)</p>
                      <p className="font-semibold tabular-nums">
                        {accounts.length - included.length}
                      </p>
                    </div>
                  </div>
                </>
              )}
              {summaryAction && (
                <div className="ml-auto flex items-center gap-2">{summaryAction}</div>
              )}
              {showAction && (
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
              )}
            </div>
          </Card>
        </div>
      )}
      {children}
      {children && showAction && (
        <Card>
          <div className="flex p-5">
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
      )}
      {response && (
        <ApprovalResult
          response={response}
          context={context}
          pending={pending || mismatch}
          notices={lastRequest?.notices ?? []}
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
          className={`approval-dialog ${closing ? 'closing' : ''} m-auto w-[calc(100%-2rem)] max-w-lg rounded-card border border-border bg-surface p-6 text-text shadow-xl backdrop:bg-black/60`}
          ref={dialog}
          aria-labelledby="approve-title"
          onCancel={(event) => {
            event.preventDefault();
            if (!pending) closeDialog();
          }}
        >
          <h3 className="mb-4 text-xl font-bold" id="approve-title">
            Confirm approval
          </h3>
          <div className="space-y-2 rounded-lg bg-surface-muted p-4 text-sm">
            <p>Credit {credited.length} accounts</p>
            <p>
              Notify {emails + sms} customers ({emails} by email, {sms} by SMS)
            </p>
            {alreadyCredited.length > 0 && (
              <p>
                <strong>{alreadyCredited.length} already credited</strong>.
              </p>
            )}
            {zero.length > 0 && (
              <div>
                <p>
                  <strong>{zero.length} no credit owed</strong>. Nothing is written for them.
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
                <strong>{accounts.length - included.length} excluded (by you)</strong>. Nothing is
                written for them.
              </p>
            )}
            <p>
              Totals:{' '}
              {Object.entries(totals)
                .map(([currency, cents]) => `${currency} ${formatMoney(cents, currency)}`)
                .join(', ')}
            </p>
          </div>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="primary" disabled={pending || closing} onClick={() => void confirm()}>
              Confirm approval
            </Button>
            <Button disabled={pending || closing} onClick={closeDialog}>
              Cancel
            </Button>
          </div>
        </dialog>
      )}
    </>
  );
}
