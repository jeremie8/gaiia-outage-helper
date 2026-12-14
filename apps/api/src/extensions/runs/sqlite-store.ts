import { DatabaseSync } from 'node:sqlite';
import { creditRunSchema, type CreditRun } from '@oca/shared';
import type { RunStore } from './store.js';

export function createSqliteRunStore(path: string): RunStore {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS credit_runs (
      id TEXT PRIMARY KEY, incident_id TEXT NOT NULL, run_number INTEGER NOT NULL,
      data TEXT NOT NULL, UNIQUE (incident_id, run_number)
    );
    CREATE TABLE IF NOT EXISTS credit_run_lines (
      run_id TEXT NOT NULL REFERENCES credit_runs(id), position INTEGER NOT NULL,
      data TEXT NOT NULL, PRIMARY KEY (run_id, position)
    );
  `);
  const insertRun = db.prepare('INSERT INTO credit_runs VALUES (?, ?, ?, ?)');
  const insertLine = db.prepare('INSERT INTO credit_run_lines VALUES (?, ?, ?)');
  const linesForRun = db.prepare(
    'SELECT data FROM credit_run_lines WHERE run_id = ? ORDER BY position',
  );
  const runById = db.prepare('SELECT data FROM credit_runs WHERE id = ?');
  const runsForIncident = db.prepare(
    'SELECT id, data FROM credit_runs WHERE incident_id = ? ORDER BY run_number',
  );
  const nextNumber = db.prepare(
    'SELECT COALESCE(MAX(run_number), 0) + 1 AS next FROM credit_runs WHERE incident_id = ?',
  );

  function read(row: Record<string, unknown>): CreditRun {
    const data: unknown = JSON.parse(String(row.data));
    const header = creditRunSchema.omit({ lines: true }).parse(data);
    const lines = linesForRun
      .all(header.id)
      .map((line) => JSON.parse(String(line.data)) as unknown);
    return creditRunSchema.parse({ ...header, lines });
  }

  return {
    clear() {
      return Promise.resolve().then(() => {
        db.exec('BEGIN');
        try {
          db.exec('DELETE FROM credit_run_lines');
          const count = Number(db.prepare('DELETE FROM credit_runs').run().changes);
          db.exec('COMMIT');
          return count;
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      });
    },
    listForIncident(incidentId) {
      return Promise.resolve().then(() =>
        runsForIncident.all(incidentId).flatMap((row) => {
          try {
            return [read(row)];
          } catch {
            console.error('Skipping invalid stored credit run', { incidentId, runId: row.id });
            return [];
          }
        }),
      );
    },
    assertHistoryComplete(incidentId) {
      return Promise.resolve().then(() => {
        runsForIncident.all(incidentId).forEach(read);
      });
    },
    nextRunNumber(incidentId) {
      return Promise.resolve().then(() => Number(nextNumber.get(incidentId)?.next));
    },
    save(run) {
      return Promise.resolve().then(() => {
        const { lines, ...header } = creditRunSchema.parse(run);
        db.exec('BEGIN');
        try {
          insertRun.run(header.id, header.incidentId, header.runNumber, JSON.stringify(header));
          lines.forEach((line, position) =>
            insertLine.run(header.id, position, JSON.stringify(line)),
          );
          db.exec('COMMIT');
        } catch (error) {
          db.exec('ROLLBACK');
          throw error;
        }
      });
    },
    get(runId) {
      return Promise.resolve().then(() => {
        const row = runById.get(runId);
        return row ? read(row) : undefined;
      });
    },
  };
}
