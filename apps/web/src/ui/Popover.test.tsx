import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { Popover } from './Popover.js';

it('places a tooltip below a trigger near the top edge', () => {
  render(<Popover details="Details">Trigger</Popover>);
  const trigger = screen.getByText('Trigger').parentElement!;
  vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 2,
    bottom: 22,
    right: 40,
    width: 40,
    height: 20,
    x: 0,
    y: 2,
    toJSON: () => ({}),
  });
  fireEvent.mouseEnter(trigger);
  const tooltip = screen.getByRole('tooltip');
  expect(tooltip.style.top).toBe('26px');
  expect(tooltip.style.left).toBe('8px');
});
