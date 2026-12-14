import { describe, expect, it } from 'vitest';
import type { DataSource } from '../datasource/types.js';
import { GaiiaError } from '../gaiia/client.js';
import { writeNotes } from './write-notes.js';

function fakeSource() {
  const stored = new Map<string, { id: string; content: string }[]>();
  const creates: string[] = [];
  let active = 0;
  let maxActive = 0;
  let failingAccount: string | undefined;
  let failingOperation: 'list' | 'create' = 'list';

  async function perform<T>(accountId: string, operation: 'list' | 'create', fn: () => T) {
    active++;
    maxActive = Math.max(maxActive, active);
    try {
      await new Promise((resolve) => setTimeout(resolve, 1));
      if (accountId === failingAccount && operation === failingOperation) {
        throw new Error('secret-key\n    at private stack');
      }
      return fn();
    } finally {
      active--;
    }
  }

  const source: DataSource = {
    deleteAccountNote: async () => {},
    listIncidents: () => Promise.resolve([]),
    getIncidentContext: () => Promise.reject(new Error('not used')),
    listAccountNotes: (accountId) => perform(accountId, 'list', () => stored.get(accountId) ?? []),
    createAccountNote: (accountId, html) =>
      perform(accountId, 'create', () => {
        creates.push(accountId);
        const note = { id: String(creates.length), content: html };
        stored.set(accountId, [...(stored.get(accountId) ?? []), note]);
        return { id: note.id };
      }),
  };
  return {
    source,
    creates,
    maxActive: () => maxActive,
    fail: (accountId: string, operation: 'list' | 'create') => {
      failingAccount = accountId;
      failingOperation = operation;
    },
  };
}

const notes = (ref: string) =>
  Array.from({ length: 9 }, (_, i) => ({ accountId: `account-${i}`, html: `Ref: ${ref}` }));

describe('writeNotes', () => {
  it('creates notes once per reference and preserves input order', async () => {
    const fake = fakeSource();
    const first = notes('run-1');
    expect(await writeNotes(fake.source, 'run-1', first)).toEqual(
      first.map(({ accountId }) => ({ accountId, status: 'created' })),
    );
    expect(await writeNotes(fake.source, 'run-1', first)).toEqual(
      first.map(({ accountId }) => ({ accountId, status: 'already-existed' })),
    );
    expect(fake.creates).toHaveLength(9);
    expect(await writeNotes(fake.source, 'run-2', notes('run-2'))).toEqual(
      first.map(({ accountId }) => ({ accountId, status: 'created' })),
    );
    expect(fake.creates).toHaveLength(18);
    expect(fake.maxActive()).toBe(4);
    expect(await writeNotes(fake.source, 'run-1', [])).toEqual([]);
  });

  it.each(['list', 'create'] as const)(
    'isolates %s failures and does not expose upstream errors',
    async (operation) => {
      const fake = fakeSource();
      fake.fail('account-2', operation);
      const result = await writeNotes(fake.source, 'run-1', notes('run-1'));
      expect(result[2]).toEqual({
        accountId: 'account-2',
        status: 'failed',
        message: 'Could not write account note',
      });
      expect(result.filter(({ status }) => status === 'created')).toHaveLength(8);
      expect(fake.creates).toHaveLength(8);
      expect(JSON.stringify(result)).not.toMatch(/secret-key|private stack/);
    },
  );
});

it.each([
  ['RATE_LIMITED', 'Rate limited, retry later'],
  ['ACCOUNT_NOT_FOUND', 'Account not found'],
  ['OTHER', 'Could not write account note'],
])('returns a safe note failure for %s', async (code, message) => {
  const source = fakeSource().source;
  source.listAccountNotes = () => Promise.reject(new GaiiaError(code, 'secret-key', 502));
  expect(await writeNotes(source, 'run', [{ accountId: 'a', html: 'x' }])).toEqual([
    { accountId: 'a', status: 'failed', message },
  ]);
});
