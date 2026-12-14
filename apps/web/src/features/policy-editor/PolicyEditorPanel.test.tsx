import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DEFAULT_POLICY } from '@oca/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PolicySettings } from './PolicyEditorPanel.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
function setup(id?: string, source?: string) {
  const fetcher = vi.fn(() =>
    Promise.resolve(Response.json({ policy: DEFAULT_POLICY, source: source ?? 'config' })),
  );
  vi.stubGlobal('fetch', fetcher);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <PolicySettings id={id} source={source} />
    </QueryClientProvider>,
  );
  return fetcher;
}
it('opens global settings and saves them', async () => {
  const fetcher = setup();
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for all incidents' }));
  await screen.findByRole('dialog');
  expect(screen.getByText('Default policy for all incidents.')).toBeDefined();
  expect(screen.getByText('One-time')).toBeDefined();
  expect(screen.queryByText('ONE_TIME')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
  await waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith('/api/policy', expect.objectContaining({ method: 'PUT' })),
  );
});
it('opens incident settings and clears an override', async () => {
  const fetcher = setup('i', 'incident');
  expect(screen.getByText('Custom policy')).toBeDefined();
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for this incident' }));
  await screen.findByText('This incident uses its own policy.');
  fireEvent.click(screen.getByRole('button', { name: 'Use default policy' }));
  await waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      '/api/incidents/i/policy',
      expect.objectContaining({ method: 'DELETE' }),
    ),
  );
});
it('does not show a custom badge for the default policy', () => {
  setup('i', 'global');
  expect(screen.queryByText('Custom policy')).toBeNull();
});
