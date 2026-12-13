import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ThemeToggle } from './ThemeToggle.js';

afterEach(() => {
  cleanup();
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  vi.restoreAllMocks();
});

it('cycles themes and restores the saved choice on remount', () => {
  const view = render(<ThemeToggle />);
  fireEvent.click(screen.getByRole('button', { name: /Theme: system/ }));
  expect(document.documentElement.dataset.theme).toBe('light');
  fireEvent.click(screen.getByRole('button', { name: /Theme: light/ }));
  expect(document.documentElement.dataset.theme).toBe('dark');
  view.unmount();
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole('button', { name: /Theme: dark/ }));
  expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
});

it('works when storage is unavailable', () => {
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  render(<ThemeToggle />);
  fireEvent.click(screen.getByRole('button', { name: /Theme: system/ }));
  expect(document.documentElement.dataset.theme).toBe('light');
});
