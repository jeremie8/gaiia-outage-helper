import { describe, expect, it } from 'vitest';
import * as core from './index.js';

describe('core module contract', () => {
  it.each(['computeCredits', 'buildCsv', 'buildNoteHtml', 'runRef'] as const)(
    'exports %s as a function',
    (name) => {
      expect(typeof core[name]).toBe('function');
    },
  );
});
