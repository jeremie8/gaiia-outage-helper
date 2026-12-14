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
    Promise.resolve(Response.json({ policy: DEFAULT_POLICY, source: source ?? 'default' })),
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
  expect(screen.getByRole('button', { name: 'Credit policy for all incidents' }).textContent).toBe(
    '⚙',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for all incidents' }));
  await screen.findByRole('dialog');
  expect(screen.getByText('Applies to every incident without its own policy.')).toBeDefined();
  expect(screen.getByRole('heading', { name: 'Default credit policy' })).toBeDefined();
  expect(screen.queryByRole('button', { name: /Reset/ })).toBeNull();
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
  expect(screen.getByRole('button', { name: 'Credit policy for this incident' }).textContent).toBe(
    '⚙',
  );
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for this incident' }));
  await screen.findByText('This incident uses its own policy.');
  fireEvent.click(screen.getByRole('button', { name: 'Remove custom policy' }));
  await waitFor(() =>
    expect(fetcher).toHaveBeenCalledWith(
      '/api/incidents/i/policy',
      expect.objectContaining({ method: 'DELETE' }),
    ),
  );
});
it('does not show a custom badge for the default policy', () => {
  setup('i', 'default');
  expect(screen.queryByText('Custom policy')).toBeNull();
});

it('labels unknown values and keeps footer actions outside the scrollable body', async () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for all incidents' }));
  const dialog = await screen.findByRole('dialog');
  expect(screen.getAllByText('Unknown').length).toBeGreaterThan(0);
  expect(screen.queryByText('unknown')).toBeNull();
  const body = screen.getByLabelText('Policy settings');
  expect(body.classList.contains('overflow-y-auto')).toBe(true);
  for (const name of ['Save', 'Cancel']) {
    const button = screen.getByRole('button', { name });
    expect(dialog.contains(button)).toBe(true);
    expect(body.contains(button)).toBe(false);
  }
});
it('explains the default policy and offers no incident reset without an override', async () => {
  setup('i', 'default');
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for this incident' }));
  await screen.findByText(/Change the default with/);
  expect(screen.queryByRole('button', { name: 'Remove custom policy' })).toBeNull();
});

it('cancels on a backdrop click but not when a press starts inside', async () => {
  setup();
  fireEvent.click(screen.getByRole('button', { name: 'Credit policy for all incidents' }));
  const dialog = await screen.findByRole('dialog');
  vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
    left: 10,
    right: 110,
    top: 10,
    bottom: 110,
    width: 100,
    height: 100,
    x: 10,
    y: 10,
    toJSON: () => ({}),
  });
  fireEvent.mouseDown(screen.getByText('Who qualifies'), { clientX: 20, clientY: 20 });
  fireEvent.click(dialog, { clientX: 0, clientY: 0 });
  expect(screen.getByRole('dialog')).toBeDefined();
  fireEvent.mouseDown(dialog, { clientX: 0, clientY: 0 });
  fireEvent.click(dialog, { clientX: 0, clientY: 0 });
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
});
