import { expect, it } from 'vitest';
import { matchesSearch, nextSort, sortRows } from './sort.js';

it('keeps the original order until sorted, then toggles without mutating it', () => {
  const rows = [{ name: 'Zoe' }, { name: 'Alice' }];
  const ascending = nextSort(null, 'name');
  expect(sortRows(rows, null, (row) => row.name)).toEqual(rows);
  expect(sortRows(rows, ascending, (row) => row.name).map((row) => row.name)).toEqual([
    'Alice',
    'Zoe',
  ]);
  const descending = nextSort(ascending, 'name');
  expect(sortRows(rows, descending, (row) => row.name)).toEqual(rows);
});

it('matches search text without case or surrounding spaces', () => {
  expect(matchesSearch(' ALI ', 'Alice', 42)).toBe(true);
  expect(matchesSearch('42', 'Alice', 42)).toBe(true);
  expect(matchesSearch('bob', 'Alice', 42)).toBe(false);
});
