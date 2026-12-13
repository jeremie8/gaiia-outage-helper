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
  fireEvent.change(screen.getByLabelText('Search incidents'), { target: { value: 'ALP' } });
  expect(screen.getByText('Alpha')).toBeDefined();
  expect(screen.queryByText('Zulu')).toBeNull();
  fireEvent.change(screen.getByLabelText('Search incidents'), { target: { value: '' } });
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'RESOLVED' } });
  expect(screen.queryByText('Alpha')).toBeNull();
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ALL' } });
  const header = screen.getByRole('columnheader', { name: /Name/ });
  fireEvent.click(screen.getByRole('button', { name: /Name/ }));
  expect(header.getAttribute('aria-sort')).toBe('ascending');
  fireEvent.click(screen.getByRole('button', { name: /Name/ }));
  expect(header.getAttribute('aria-sort')).toBe('descending');
});
