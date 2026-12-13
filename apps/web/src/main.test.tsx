import { expect, it, vi } from 'vitest';

vi.mock('react-dom/client', () => ({ createRoot: () => ({ render: vi.fn() }) }));

it('retries a failed query once after a short delay', async () => {
  document.body.innerHTML = '<div id="root"></div>';
  const { queryClient } = await import('./main.js');
  expect(queryClient.getDefaultOptions().queries).toMatchObject({ retry: 1, retryDelay: 1_000 });
});
