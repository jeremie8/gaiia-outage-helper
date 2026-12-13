import { Fragment, useState, type ReactNode } from 'react';
import { explainLine, formatHours } from '@oca/core';
import type { AccountCredit, CreditLine, IncidentContext } from '@oca/shared';
import { formatMoney } from '../../money.js';
import { Badge, Card, table } from '../../ui/index.js';
import { matchesSearch, nextSort, sortRows, SortHeader, type Sort } from '../../ui/sort.js';
import { SearchInput } from '../../ui/toolbar.js';
import { visualExplanation } from './visualExplanation.js';

function endDateWarning(line: CreditLine) {
  return line.credited &&
    line.steps?.some((step) => step?.kind === 'serviceOverlap' && step.wholeWindow)
    ? 'No end date — credited for the full outage'
    : 'No end date — service end date unavailable';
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
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<Sort<'account' | 'credit'>>(null);
  const [expanded, setExpanded] = useState<string[]>([]);
  const hasDeltas = accounts.some((account) =>
    account.lines.some(
      (line) => line.deltaCents !== undefined || line.previouslyCreditedCents !== undefined,
    ),
  );
  const visible = sortRows(
    accounts.filter((account) => {
      const details = context.accounts.find((item) => item.id === account.accountId);
      return matchesSearch(
        search,
        details?.displayName ?? account.accountId,
        details ? `#${details.readableId}` : '',
      );
    }),
    sort,
    (account, key) =>
      key === 'account'
        ? (context.accounts.find((item) => item.id === account.accountId)?.displayName ??
          account.accountId)
        : Object.entries(account.totalsByCurrency)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([currency, cents]) => `${currency}:${String(cents).padStart(16, '0')}`)
            .join('|'),
  );
  if (!sort)
    visible.sort(
      (a, b) =>
        Number(!Object.values(a.totalsByCurrency).some((cents) => cents > 0)) -
        Number(!Object.values(b.totalsByCurrency).some((cents) => cents > 0)),
    );
  return (
    <Card
      title="Accounts"
      actions={<SearchInput label="Search accounts" value={search} onChange={setSearch} />}
    >
      <div className="px-5">
        {search.trim() && (
          <p className="mt-2 text-sm text-text-muted">
            Showing {visible.length} of {accounts.length} accounts
          </p>
        )}
      </div>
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
              <SortHeader
                label="Account"
                sortKey="account"
                sort={sort}
                onSort={(key) => setSort(nextSort(sort, key))}
              />
              <SortHeader
                label="Credit"
                sortKey="credit"
                sort={sort}
                onSort={(key) => setSort(nextSort(sort, key))}
                numeric
              />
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
            {visible.map((account) => {
              const details = context.accounts.find((item) => item.id === account.accountId);
              const name = details?.displayName ?? account.accountId;
              const isExpanded = expanded.includes(account.accountId);
              const noCredit = !Object.values(account.totalsByCurrency).some((cents) => cents > 0);
              const plans = new Map<string, { name: string; credited: boolean; count: number }>();
              account.lines.forEach((line) => {
                const credited = line.credited && line.creditCents > 0;
                const key = JSON.stringify([line.productName, credited]);
                const plan = plans.get(key);
                plans.set(key, {
                  name: line.productName,
                  credited,
                  count: (plan?.count ?? 0) + 1,
                });
              });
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
                    className={`${table.row} transition-colors duration-150 motion-reduce:transition-none ${excluded || noCredit ? '[&>td:not(:last-child)]:opacity-50 [&>th]:opacity-50' : ''}`}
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
                        <>
                          <Badge>No credit owed</Badge> <Badge>No subscriptions</Badge>
                        </>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span>
                            {(() => {
                              const count = account.lines.filter(
                                (line) => line.credited && line.creditCents > 0,
                              ).length;
                              return noCredit || count === 0
                                ? 'No plans credited'
                                : account.lines.length === 1
                                  ? `${count} plan credited`
                                  : count === account.lines.length
                                    ? `All ${count} plans credited`
                                    : `${count} of ${account.lines.length} plans credited`;
                            })()}
                          </span>
                          {noCredit && <Badge>No credit owed</Badge>}
                          {[
                            ...new Set(
                              account.lines
                                .filter((line) => line.warnings?.includes('missingEndDate'))
                                .map(endDateWarning),
                            ),
                          ].map((warning) => (
                            <span key={warning} title={warning} aria-label={warning}>
                              ⚠
                            </span>
                          ))}
                          {[...plans]
                            .sort(([, a], [, b]) => Number(b.credited) - Number(a.credited))
                            .map(([key, plan]) =>
                              plan.credited ? (
                                <Badge key={key}>
                                  {plan.name}
                                  {plan.count > 1 && ` ×${plan.count}`}
                                </Badge>
                              ) : (
                                <span
                                  key={key}
                                  aria-label={`${plan.name}, not credited${plan.count > 1 ? `, ${plan.count} plans` : ''}`}
                                  className="inline-flex rounded-md border border-dashed border-border px-2.5 py-1 text-xs font-semibold text-text-muted"
                                >
                                  {plan.name}
                                  {plan.count > 1 && ` ×${plan.count}`}
                                </span>
                              ),
                            )}
                          {noCredit &&
                            [
                              ...new Set(
                                account.lines.map((line) => {
                                  const visual = visualExplanation(line);
                                  return visual?.kind === 'reason'
                                    ? visual.label
                                    : visual?.kind === 'formula' && visual.price === 0
                                      ? 'Zero price'
                                      : 'No credit';
                                }),
                              ),
                            ].map((reason) => <Badge key={reason}>{reason}</Badge>)}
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
                      {!noCredit && (
                        <input
                          type="checkbox"
                          aria-label={`Exclude ${name} ${details ? `(#${details.readableId})` : account.accountId}`}
                          checked={excluded}
                          onChange={() => toggleExcluded(account.accountId)}
                        />
                      )}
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
                              {line.warnings?.includes('missingEndDate') && (
                                <Badge>{endDateWarning(line)}</Badge>
                              )}
                              {visual !== null && (
                                <details className="mt-1 text-xs text-text-muted">
                                  <summary
                                    className="cursor-pointer"
                                    tabIndex={isExpanded ? 0 : -1}
                                  >
                                    Details
                                  </summary>
                                  <p>{explainLine(line)}</p>
                                </details>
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
