import { describe, expect, it } from 'vitest';
import { createGaiiaClient } from '../../src/gaiia/client.js';
import { parseSeedFlags } from '../../../../scripts/seed/flags.js';
import { selectApprovalNotes } from '../../../../scripts/seed/reset-notes-plan.js';
import { resetNotes } from '../../../../scripts/seed/reset-notes.js';

const matching = '[JV-POC] Outage credit approved: Ref: OC-incident-R1';

describe('reset approval notes', () => {
  it('selects only notes with both markers', () => {
    const notes = [
      { content: matching },
      { content: '[JV-POC] Outage credit approved' },
      { content: 'Ref: OC-other' },
    ];
    expect(selectApprovalNotes(notes)).toEqual([notes[0]]);
  });

  it('rejects incompatible flags', () => {
    for (const flag of ['--resolve', '--check-notes']) {
      expect(() => parseSeedFlags(['--reset-notes', flag])).toThrow('cannot be combined');
    }
    expect(parseSeedFlags(['--reset-notes'])['reset-notes']).toBe(true);
  });

  it('continues after deletion errors and reports the final count', async () => {
    const deleted: string[] = [];
    const output: string[] = [];
    const pageInfo = { hasNextPage: false, endCursor: null };
    const fetcher: typeof fetch = (_input, init) => {
      const { query, variables } = JSON.parse(
        typeof init?.body === 'string' ? init.body : '{}',
      ) as {
        query: string;
        variables: Record<string, string>;
      };
      let data: unknown;
      if (query.includes('query ListIncidents')) {
        const name = (variables.filters as unknown as { name: { equals: string } }).name.equals;
        data = { incidents: { nodes: [{ id: name, name }], pageInfo } };
      } else if (query.includes('query IncidentWithImpactedAccounts')) {
        data = {
          incident: {
            impactedAccounts: { nodes: [{ account: { id: 'account', readableId: 42 } }], pageInfo },
          },
        };
      } else if (query.includes('query AccountNotes')) {
        data = {
          account: {
            notes: {
              nodes: [
                { id: 'bad', content: matching },
                { id: 'good', content: matching },
                { id: 'keep', content: 'Ref: OC-other' },
              ],
              pageInfo,
            },
          },
        };
      } else {
        deleted.push(variables.noteId ?? '');
        data = {
          deleteNote: {
            errors:
              variables.noteId === 'bad' ? [{ code: 'NOT_NOTE_CREATOR', message: 'denied' }] : [],
            note: variables.noteId === 'bad' ? null : { id: variables.noteId },
          },
        };
      }
      return Promise.resolve(new Response(JSON.stringify({ data }), { status: 200 }));
    };
    const client = createGaiiaClient({ apiKey: 'test-key', fetch: fetcher });
    expect(await resetNotes(client, (line) => output.push(line))).toBe(false);
    expect(deleted).toEqual(['bad', 'good']);
    expect(output.join('\n')).toContain('NOT_NOTE_CREATOR');
    expect(output.join('\n')).toContain('account #42: Ref: OC-incident-R1');
    expect(output.at(-1)).toBe('Deleted 1 notes.');
  });
});
