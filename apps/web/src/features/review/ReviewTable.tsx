import { Fragment, useState } from 'react';
import { explainLine, formatHours } from '@oca/core';
import type { AccountCredit, CreditLine, IncidentContext } from '@oca/shared';
import { formatMoney } from '../../money.js';
import { Badge, Card, table } from '../../ui/index.js';
import { matchesSearch, nextSort, sortRows, SortHeader, type Sort } from '../../ui/sort.js';
import { SearchInput } from '../../ui/toolbar.js';
import { Popover } from '../../ui/Popover.js';
import { visualExplanation } from './visualExplanation.js';

export function isAlreadyCredited(account: AccountCredit) {
  return (
    !Object.values(account.totalsByCurrency).some((cents) => cents > 0) &&
    account.lines.every((line) => (line.deltaCents ?? line.creditCents) <= 0) &&
    account.lines.some((line) => (line.previouslyCreditedCents ?? 0) > 0)
  );
}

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

function summary(line: CreditLine) {
  const visual = visualExplanation(line);
  if (!visual) return 'Explanation unavailable';
  if (visual.kind === 'reason') return visual.label;
  if (visual.price === 0) return 'Zero price';
  return `${money(visual.price, line.currency)}/mo × ${Number.isInteger(visual.days) ? `${visual.days} of ${visual.period} days` : `${formatHours(visual.hours)} of ${formatHours(visual.period * 24)}`} = ${money(visual.uncapped ?? line.creditCents, line.currency)}${visual.uncapped !== undefined ? `, capped at ${money(line.creditCents, line.currency)}` : ''}${visual.chips.length ? ` · ${visual.chips.join(' · ')}` : ''}`;
}

function creditedTime(lines: CreditLine[]) {
  const days = lines
    .filter((line) => line.credited && line.creditCents > 0)
    .map((line) => line.creditedDays);
  if (!days.length) return '—';
  const min = Math.min(...days),
    max = Math.max(...days);
  const unit = Number.isInteger(min) && Number.isInteger(max) ? 'days' : 'h';
  const value = (n: number) => (unit === 'days' ? String(n) : String(Number((n * 24).toFixed(2))));
  return `${value(min)}${min === max ? '' : `–${value(max)}`} ${unit === 'days' && max === 1 ? 'day' : unit}`;
}

function Explanation({ line }: { line: CreditLine }) {
  return (
    <Popover
      details={
        <>
          {explainLine(line)} {line.warnings?.includes('missingEndDate') && endDateWarning(line)}
        </>
      }
    >
      {summary(line)}
    </Popover>
  );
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
            <col className="w-[17%]" />
            <col className="w-[10%]" />
            <col className="w-[17%]" />
            <col className="w-[10%]" />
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
              <th className={table.cell}>Plans</th>
              <th className={table.cell}>Credited time</th>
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
              const alreadyCredited = isAlreadyCredited(account);
              const prior = new Map<string, number>();
              account.lines.forEach((line) =>
                prior.set(
                  line.currency,
                  (prior.get(line.currency) ?? 0) + (line.previouslyCreditedCents ?? 0),
                ),
              );
              const planList = [...plans].sort(
                ([, a], [, b]) => Number(b.credited) - Number(a.credited),
              );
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
                      {name} {details && `(#${details.readableId})`}
                    </th>
                    <td className={`${table.cell} ${table.numeric}`}>
                      {Object.entries(account.totalsByCurrency).length === 0
                        ? 'No credit'
                        : Object.entries(account.totalsByCurrency).map(([currency, cents]) => (
                            <div key={currency}>{money(cents, currency)}</div>
                          ))}
                    </td>
                    <td className={`${table.cell} whitespace-normal break-words`}>
                      <div className="flex flex-wrap gap-1.5">
                        {(planList.length > 3 ? planList.slice(0, 2) : planList).map(
                          ([key, plan]) =>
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
                        {planList.length > 3 && <Badge>+{planList.length - 2}</Badge>}
                      </div>
                    </td>
                    <td className={table.cell}>{creditedTime(account.lines)}</td>
                    <td className={`${table.cell} whitespace-normal break-words`}>
                      {alreadyCredited ? (
                        <Popover
                          details={account.lines.map((line) => (
                            <p key={line.subscriptionId}>
                              {line.productName}: {explainLine(line)}{' '}
                              {line.warnings?.includes('missingEndDate') && endDateWarning(line)}
                            </p>
                          ))}
                        >
                          Already credited:{' '}
                          {[...prior]
                            .filter(([, cents]) => cents > 0)
                            .map(([currency, cents]) => money(cents, currency))
                            .join(', ')}
                        </Popover>
                      ) : account.lines.length === 0 ? (
                        <>
                          <Badge>No credit owed</Badge> <Badge>No subscriptions</Badge>
                        </>
                      ) : (
                        <>
                          {noCredit && (
                            <>
                              <span>No plans credited</span> ·{' '}
                            </>
                          )}
                          <Popover
                            details={account.lines.map((line) => (
                              <p key={line.subscriptionId}>
                                {line.productName}: {explainLine(line)}{' '}
                                {line.warnings?.includes('missingEndDate') && endDateWarning(line)}
                              </p>
                            ))}
                          >
                            {[...new Set(account.lines.map(summary))].join(' · ')}
                          </Popover>
                        </>
                      )}
                      {account.lines.length >= 2 && (
                        <button
                          type="button"
                          className="ml-2 rounded text-accent focus-visible:outline-2 focus-visible:outline-accent"
                          aria-expanded={isExpanded}
                          onClick={toggleExpanded}
                        >
                          <span aria-hidden="true">{isExpanded ? '▾' : '▸'}</span>{' '}
                          {account.lines.length} plans
                        </button>
                      )}
                      {[
                        ...new Set(
                          account.lines
                            .filter((line) => line.warnings?.includes('missingEndDate'))
                            .map(endDateWarning),
                        ),
                      ].map((warning) => (
                        <span key={warning} title={warning} aria-label={warning}>
                          {' '}
                          ⚠
                        </span>
                      ))}
                    </td>
                    {hasDeltas && (
                      <>
                        <td className={`${table.cell} ${table.numeric}`}>
                          {account.lines.length === 1 &&
                          account.lines[0]!.previouslyCreditedCents !== undefined
                            ? money(
                                account.lines[0]!.previouslyCreditedCents,
                                account.lines[0]!.currency,
                              )
                            : '—'}
                        </td>
                        <td className={`${table.cell} ${table.numeric}`}>
                          {account.lines.length === 1 && account.lines[0]!.deltaCents !== undefined
                            ? money(account.lines[0]!.deltaCents, account.lines[0]!.currency)
                            : '—'}
                        </td>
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
                  {isExpanded &&
                    account.lines.map((line) => (
                      <tr
                        key={line.subscriptionId}
                        className={`bg-surface-muted ${excluded ? 'opacity-50' : ''}`}
                      >
                        <th
                          scope="row"
                          className={`${table.cell} whitespace-normal text-left font-normal`}
                        >
                          <Badge>{line.productName}</Badge>
                        </th>
                        <td className={`${table.cell} ${table.numeric}`}>
                          {money(line.creditCents, line.currency)}
                        </td>
                        <td className={table.cell}>—</td>
                        <td className={table.cell}>{creditedTime([line])}</td>
                        <td className={`${table.cell} whitespace-normal break-words`}>
                          <Explanation line={line} />
                        </td>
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
