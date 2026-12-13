import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { IncidentList } from './IncidentList.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('filters incidents and toggles sorting', async () => {
  const incident = {
    id: '1',
    readableId: 1,
    name: 'Zulu',
    status: 'RESOLVED',
    severity: 'HIGH',
    startedAt: '2026-01-01T00:00:00Z',
    resolvedAt: '2026-01-02T00:00:00Z',
    impactedAccountCount: 2,
  };
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValue(
        Response.json([
          incident,
          { ...incident, id: '2', name: 'Alpha', status: 'ONGOING', resolvedAt: null },
        ]),
      ),
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <IncidentList onSelect={() => {}} />
    </QueryClientProvider>,
  );
  await screen.findByText('Zulu');
  expect(screen.getByRole('columnheader', { name: /Start \(UTC\)/ })).toBeDefined();
  expect(screen.getByRole('columnheader', { name: 'End (UTC)' })).toBeDefined();
  expect(screen.getAllByText('Jan 1, 2026, 00:00')).toHaveLength(2);
  expect(screen.getByText('Jan 2, 2026, 00:00')).toBeDefined();
  fireEvent.change(screen.getByLabelText('Search incidents'), { target: { value: 'ALP' } });
  expect(screen.getByText('Alpha')).toBeDefined();
  expect(screen.queryByText('Zulu')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Clear search incidents' }));
  expect(screen.getByLabelText<HTMLInputElement>('Search incidents').value).toBe('');
  fireEvent.keyDown(screen.getByRole('radio', { name: /All/ }), { key: 'ArrowRight' });
  expect(screen.queryByText('Alpha')).toBeNull();
  expect(screen.getByRole('radio', { name: /Resolved/ }).getAttribute('aria-checked')).toBe('true');
  fireEvent.click(screen.getByRole('radio', { name: /All/ }));
  expect(screen.getByRole('columnheader', { name: /Name/ }).className).toBe(
    screen.getByRole('columnheader', { name: 'Severity' }).className,
  );
  const header = screen.getByRole('columnheader', { name: /Name/ });
  fireEvent.click(screen.getByRole('button', { name: /Name/ }));
  expect(header.getAttribute('aria-sort')).toBe('ascending');
  fireEvent.click(screen.getByRole('button', { name: /Name/ }));
  expect(header.getAttribute('aria-sort')).toBe('descending');
});
