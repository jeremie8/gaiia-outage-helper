import type { ReactNode } from 'react';
import { table } from './index.js';

export type Sort<K extends string> = { key: K; direction: 'ascending' | 'descending' } | null;
export function nextSort<K extends string>(sort: Sort<K>, key: K): Sort<K> {
  return {
    key,
    direction: sort?.key === key && sort.direction === 'ascending' ? 'descending' : 'ascending',
  };
}
export function matchesSearch(query: string, ...values: (string | number)[]): boolean {
  const term = query.trim().toLowerCase();
  return values.some((value) => String(value).toLowerCase().includes(term));
}
export function sortRows<T, K extends string>(
  rows: T[],
  sort: Sort<K>,
  value: (row: T, key: K) => string | number,
): T[] {
  if (!sort) return rows;
  return [...rows].sort((a, b) => {
    const x = value(a, sort.key),
      y = value(b, sort.key);
    const result =
      typeof x === 'number' && typeof y === 'number'
        ? x - y
        : String(x).localeCompare(String(y), undefined, { sensitivity: 'base', numeric: true });
    return sort.direction === 'ascending' ? result : -result;
  });
}
export function SortHeader<K extends string>({
  label,
  sortKey,
  sort,
  onSort,
  numeric = false,
}: {
  label: ReactNode;
  sortKey: K;
  sort: Sort<K>;
  onSort: (key: K) => void;
  numeric?: boolean;
}) {
  const active = sort?.key === sortKey;
  return (
    <th
      scope="col"
      className={`${table.cell}${numeric ? ` ${table.numeric}` : ''}`}
      aria-sort={active ? sort.direction : undefined}
    >
      <button
        className="group inline-flex items-center gap-1 font-inherit uppercase tracking-inherit focus-visible:outline-2 focus-visible:outline-accent"
        type="button"
        onClick={() => onSort(sortKey)}
      >
        {label}
        <span
          aria-hidden="true"
          className={
            active
              ? 'text-accent'
              : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }
        >
          {active ? (sort.direction === 'ascending' ? '↑' : '↓') : '↕'}
        </span>
      </button>
    </th>
  );
}
