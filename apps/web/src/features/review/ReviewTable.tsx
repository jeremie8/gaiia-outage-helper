import { Fragment, useState } from 'react';
import { explainLine } from '@oca/core';
import type { AccountCredit, CreditLine, IncidentContext } from '@oca/shared';
import { formatMoney } from '../../money.js';
import { Card, table } from '../../ui/index.js';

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
        <table className="w-full text-sm">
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
                    className={`${table.row} ${excluded ? 'text-text-muted [&>td:not(:last-child)]:line-through [&>th]:line-through' : ''}`}
                  >
                    <th scope="row" className={`${table.cell} text-left`}>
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
                        <span aria-hidden="true">{isExpanded ? '▾' : '▸'}</span> {name}{' '}
                        {details && `(#${details.readableId})`}
                      </button>
                    </th>
                    <td className={`${table.cell} ${table.numeric}`}>
                      {Object.entries(account.totalsByCurrency).length === 0
                        ? 'No credit'
                        : Object.entries(account.totalsByCurrency).map(([currency, cents]) => (
                            <div key={currency}>{money(cents, currency)}</div>
                          ))}
                    </td>
                    <td className={table.cell}>
                      {account.lines.length === 0
                        ? 'No subscriptions'
                        : account.lines.length === 1
                          ? explanation(account.lines[0]!).split('. ')[0]
                          : `${account.lines.filter((line) => line.credited).length} of ${account.lines.length} subscriptions credited; expand for details`}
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
                  {isExpanded &&
                    account.lines.map((line) => (
                      <tr
                        key={line.subscriptionId}
                        className={`border-t border-border bg-surface-muted ${line.creditCents === 0 ? 'text-text-muted' : ''} ${excluded ? 'text-text-muted [&>td]:line-through [&>th]:line-through' : ''}`}
                      >
                        <th scope="row" className={`${table.cell} pl-12 text-left font-normal`}>
                          {line.productName}
                        </th>
                        <td className={`${table.cell} ${table.numeric}`}>
                          {money(line.creditCents, line.currency)}
                        </td>
                        <td className={`${table.cell} whitespace-normal`}>{explanation(line)}</td>
                        {hasDeltas && (
                          <>
                            <td className={`${table.cell} ${table.numeric}`}>
                              {line.previouslyCreditedCents === undefined
                                ? '—'
                                : money(line.previouslyCreditedCents, line.currency)}
                            </td>
                            <td className={`${table.cell} ${table.numeric}`}>
                              {line.deltaCents === undefined
                                ? '—'
                                : money(line.deltaCents, line.currency)}
                            </td>
                          </>
                        )}
                        <td />
                      </tr>
                    ))}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
