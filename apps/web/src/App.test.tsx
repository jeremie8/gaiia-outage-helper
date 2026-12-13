import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from './App.js';

const incidents = [
  {
    id: 'ongoing',
    readableId: 1,
    name: 'Ongoing outage',
    status: 'ONGOING',
    severity: 'HIGH',
    startedAt: '2026-06-12T00:00:00Z',
    resolvedAt: null,
    impactedAccountCount: 2,
  },
  {
    id: 'resolved/1',
    readableId: 2,
    name: 'Resolved outage',
    status: 'RESOLVED',
    severity: 'LOW',
    startedAt: '2026-06-10T00:00:00Z',
    resolvedAt: '2026-06-11T00:00:00Z',
    impactedAccountCount: 3,
  },
];
function renderApp() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>,
  );
}
function mockFetch(data: unknown, status = 200) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string) =>
      Promise.resolve(
        url === '/api/health'
          ? Response.json({ ok: true, dataSource: 'mock' })
          : Response.json(data, { status }),
      ),
    ),
  );
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.history.replaceState(null, '', '/');
});
describe('incidents', () => {
  it('lists resolved incidents first and opens a selection', async () => {
    mockFetch([...incidents].reverse());
    renderApp();
    expect(await screen.findByText('mock')).toBeDefined();
    const rows = await screen.findAllByRole('row');
    expect(within(rows[1]!).getByText('Resolved outage')).toBeDefined();
    expect(within(rows[2]!).getByText('Ongoing outage')).toBeDefined();
    fireEvent.click(screen.getByRole('link', { name: 'Resolved outage' }));
    expect(window.location.search).toBe('?incident=resolved%2F1');
    expect(screen.getByRole('heading', { name: 'Resolved outage' })).toBeDefined();
    fireEvent.click(screen.getByRole('link', { name: /Back to incidents/ }));
    expect(window.location.search).toBe('');
  });
  it('shows loading and empty states', async () => {
    let resolve!: (response: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        url === '/api/health'
          ? Promise.resolve(Response.json({ ok: true, dataSource: 'mock' }))
          : new Promise<Response>((r) => {
              resolve = r;
            }),
      ),
    );
    renderApp();
    expect(screen.getByText('Loading incidents…')).toBeDefined();
    resolve(Response.json([]));
    expect(await screen.findByText('No incidents found.')).toBeDefined();
  });
  it('shows an error for a 502 response', async () => {
    mockFetch({ error: 'UPSTREAM_ERROR' }, 502);
    renderApp();
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Could not load incidents. Please reload the page.',
    );
  });
});
