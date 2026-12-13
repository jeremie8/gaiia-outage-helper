import { Fragment, useState } from 'react';
import { explainLine } from '@oca/core';
import type { AccountCredit, CreditLine, IncidentContext } from '@oca/shared';
import { formatMoney } from '../../money.js';
import styles from './ReviewPage.module.css';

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
    <div className={styles.scroll}>
      <table>
        <thead>
          <tr>
            <th>Account</th>
            <th>Credit</th>
            <th>Explanation</th>
            {hasDeltas && (
              <>
                <th>Previously credited</th>
                <th>Delta</th>
              </>
            )}
            <th>Exclude</th>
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
                <tr className={excluded ? styles.excluded : undefined}>
                  <th scope="row">
                    <button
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
                      {name} {details && `(#${details.readableId})`}
                    </button>
                  </th>
                  <td>
                    {Object.entries(account.totalsByCurrency).length === 0
                      ? 'No credit'
                      : Object.entries(account.totalsByCurrency).map(([currency, cents]) => (
                          <div key={currency}>{money(cents, currency)}</div>
                        ))}
                  </td>
                  <td>
                    {account.lines.length === 0
                      ? 'No subscriptions'
                      : account.lines.length === 1
                        ? explanation(account.lines[0]!).split('. ')[0]
                        : `${account.lines.filter((line) => line.credited).length} of ${account.lines.length} subscriptions credited; expand for details`}
                  </td>
                  {hasDeltas && (
                    <>
                      <td>—</td>
                      <td>—</td>
                    </>
                  )}
                  <td>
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
                      className={`${line.creditCents === 0 ? styles.zero : ''} ${excluded ? styles.excluded : ''}`}
                    >
                      <th scope="row">{line.productName}</th>
                      <td>{money(line.creditCents, line.currency)}</td>
                      <td>{explanation(line)}</td>
                      {hasDeltas && (
                        <>
                          <td>
                            {line.previouslyCreditedCents === undefined
                              ? '—'
                              : money(line.previouslyCreditedCents, line.currency)}
                          </td>
                          <td>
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
  );
}
