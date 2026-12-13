import { expect, it } from 'vitest';
import { formatDate, formatDuration } from './dateTime.js';

it('formats UTC dates and durations', () => {
  expect(formatDate('2026-11-03T06:00:00Z')).toBe('Nov 3, 2026, 06:00 UTC');
  expect(formatDuration('2026-11-03T00:00:00Z', '2026-11-06T00:00:00Z')).toBe('3d 0h');
  expect(formatDuration('2026-11-03T00:00:00Z', '2026-11-05T00:30:00Z')).toBe('2d 0h');
  expect(formatDuration('2026-11-03T00:00:00Z', null, Date.parse('2026-11-03T01:30:00Z'))).toBe(
    '1h 30m (ongoing)',
  );
});
