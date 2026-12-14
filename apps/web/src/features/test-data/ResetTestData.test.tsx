import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ResetTestData } from './ResetTestData.js';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
function setup(ok = true) {
  const fetcher = vi.fn(() =>
    Promise.resolve(
      Response.json(
        ok
          ? { deletedNotes: 12, clearedRuns: 3 }
          : { error: 'RESET_INCOMPLETE', deletedNotes: 0, failedNotes: 1 },
        {
          status: ok ? 200 : 502,
        },
      ),
    ),
  );
  vi.stubGlobal('fetch', fetcher);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  render(
    <QueryClientProvider client={client}>
      <ResetTestData dataSource="live" />
    </QueryClientProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Reset test data' }));
  return { fetcher, invalidate };
}
it('cancels without a request', () => {
  const { fetcher } = setup();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(fetcher).not.toHaveBeenCalled();
});
it('confirms, refreshes queries and reports counts', async () => {
  const { fetcher, invalidate } = setup();
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset test data' }),
  );
  await screen.findByText('Deleted 12 notes · cleared 3 runs');
  expect(fetcher).toHaveBeenCalledWith('/api/test-data/reset', { method: 'POST' });
  expect(invalidate).toHaveBeenCalled();
});
it('explains a failure and allows retry', async () => {
  setup(false);
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset test data' }),
  );
  await waitFor(() => expect(screen.getByRole('alert').textContent).toContain('safe to try again'));
});

it('does not claim local data is intact for an unknown failure', async () => {
  setup(false);
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(Response.json({ error: 'UPSTREAM_ERROR' }, { status: 502 }))),
  );
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Reset test data' }),
  );
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Some data may have been cleared',
  );
});
