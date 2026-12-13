import { Fragment, useState, type ReactNode } from 'react';
import { explainLine, formatHours } from '@oca/core';
import type { AccountCredit, CreditLine, IncidentContext } from '@oca/shared';
import { formatMoney } from '../../money.js';
import { Badge, Card, table } from '../../ui/index.js';
import { visualExplanation } from './visualExplanation.js';

function explanation(line: CreditLine) {
  try {
    return explainLine(line);
  } catch {
    return 'Explanation unavailable';
  }
}

function money(cents: number, currency: string) {
  return currency === 'UNKNOWN'
    ? `${cents / 100} (unknown currency)`
    : formatMoney(cents, currency);
}

export function ReviewTable({
  accounts,
  context,
  excludedAccountIds,
  toggleExcluded,
}: {
  accounts: AccountCredit[];
  context: IncidentContext;
  excludedAccountIds: string[];
  toggleExcluded: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState<string[]>([]);
  const hasDeltas = accounts.some((account) =>
    account.lines.some(
      (line) => line.deltaCents !== undefined || line.previouslyCreditedCents !== undefined,
    ),
  );
  return (
    <Card title="Accounts">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[800px] table-fixed text-sm">
          <colgroup>
            <col className="w-[22%]" />
            <col className="w-[13%]" />
            <col />
            {hasDeltas && (
              <>
                <col className="w-[13%]" />
                <col className="w-[10%]" />
              </>
            )}
            <col className="w-[9%]" />
          </colgroup>
          <thead className={table.head}>
            <tr>
              <th className={table.cell}>Account</th>
              <th className={`${table.cell} ${table.numeric}`}>Credit</th>
              <th className={table.cell}>Explanation</th>
              {hasDeltas && (
                <>
                  <th className={`${table.cell} ${table.numeric}`}>Previously credited</th>
                  <th className={`${table.cell} ${table.numeric}`}>Delta</th>
                </>
              )}
              <th className={table.cell}>Exclude</th>
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => {
              const details = context.accounts.find((item) => item.id === account.accountId);
              const name = details?.displayName ?? account.accountId;
              const isExpanded = expanded.includes(account.accountId);
              const excluded = excludedAccountIds.includes(account.accountId);
              const toggleExpanded = () =>
                setExpanded((ids) =>
                  ids.includes(account.accountId)
                    ? ids.filter((id) => id !== account.accountId)
                    : [...ids, account.accountId],
                );
              return (
                <Fragment key={account.accountId}>
                  <tr
                    className={`${table.row} transition-colors duration-150 motion-reduce:transition-none ${excluded ? '[&>td:not(:last-child)]:opacity-50 [&>th]:opacity-50' : ''}`}
                  >
                    <th
                      scope="row"
                      className={`${table.cell} whitespace-normal break-words text-left`}
                    >
                      <button
                        className="inline-flex items-center gap-2 rounded text-accent focus-visible:outline-2 focus-visible:outline-accent"
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={toggleExpanded}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            toggleExpanded();
                          }
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-block transition-transform duration-150 motion-reduce:transition-none ${isExpanded ? 'rotate-90' : ''}`}
                        >
                          ▸
                        </span>{' '}
                        {name} {details && `(#${details.readableId})`}
                      </button>
                    </th>
                    <td className={`${table.cell} ${table.numeric}`}>
                      {Object.entries(account.totalsByCurrency).length === 0
                        ? 'No credit'
                        : Object.entries(account.totalsByCurrency).map(([currency, cents]) => (
                            <div key={currency}>{money(cents, currency)}</div>
                          ))}
                    </td>
                    <td className={`${table.cell} whitespace-normal break-words`}>
                      {account.lines.length === 0 ? (
                        'No subscriptions'
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>
                            {account.lines.filter((line) => line.credited).length} of{' '}
                            {account.lines.length} plans credited
                          </span>
                          {account.lines.map((line) => (
                            <Badge key={line.subscriptionId}>{line.productName}</Badge>
                          ))}
                        </div>
                      )}
                    </td>
                    {hasDeltas && (
                      <>
                        <td className={`${table.cell} ${table.numeric}`}>—</td>
                        <td className={`${table.cell} ${table.numeric}`}>—</td>
                      </>
                    )}
                    <td className={table.cell}>
                      <input
                        type="checkbox"
                        aria-label={`Exclude ${name} ${details ? `(#${details.readableId})` : account.accountId}`}
                        checked={excluded}
                        onChange={() => toggleExcluded(account.accountId)}
                      />
                    </td>
                  </tr>
                  {account.lines.map((line) => {
                    const visual = visualExplanation(line);
                    const content = (children: ReactNode) => (
                      <div
                        className={`grid transition-[grid-template-rows,opacity] duration-200 motion-reduce:transition-none ${isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                      >
                        <div className="overflow-hidden">
                          <div className="px-5 py-4">{children}</div>
                        </div>
                      </div>
                    );
                    return (
                      <tr
                        key={line.subscriptionId}
                        aria-hidden={!isExpanded}
                        className={`bg-surface-muted transition-colors duration-150 hover:bg-surface-muted/60 motion-reduce:transition-none ${excluded ? 'opacity-50' : ''}`}
                      >
                        <th scope="row" className="break-words text-left font-normal">
                          {content(<Badge>{line.productName}</Badge>)}
                        </th>
                        <td className={`${table.numeric} break-words`}>
                          {content(money(line.creditCents, line.currency))}
                        </td>
                        <td className="break-words">
                          {content(
                            <div>
                              {visual === null ? (
                                'Explanation unavailable'
                              ) : visual.kind === 'reason' ? (
                                <Badge>{visual.label}</Badge>
                              ) : (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span>
                                    {money(visual.price, line.currency)}/mo ×{' '}
                                    {Number.isInteger(visual.days)
                                      ? `${visual.days} of ${visual.period} days`
                                      : `${formatHours(visual.hours)} of ${formatHours(visual.period * 24)}`}{' '}
                                    = {money(visual.uncapped ?? line.creditCents, line.currency)}
                                    {visual.uncapped !== undefined &&
                                      `, capped at ${money(line.creditCents, line.currency)}`}
                                  </span>
                                  {visual.chips.map((chip) => (
                                    <Badge key={chip}>{chip}</Badge>
                                  ))}
                                </div>
                              )}
                              {visual !== null && (
                                <p className="mt-1 text-xs text-text-muted">{explanation(line)}</p>
                              )}
                            </div>,
                          )}
                        </td>
                        {hasDeltas && (
                          <>
                            <td className={`${table.numeric} break-words`}>
                              {content(
                                line.previouslyCreditedCents === undefined
                                  ? '—'
                                  : money(line.previouslyCreditedCents, line.currency),
                              )}
                            </td>
                            <td className={`${table.numeric} break-words`}>
                              {content(
                                line.deltaCents === undefined
                                  ? '—'
                                  : money(line.deltaCents, line.currency),
                              )}
                            </td>
                          </>
                        )}
                        <td />
                      </tr>
                    );
                  })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
