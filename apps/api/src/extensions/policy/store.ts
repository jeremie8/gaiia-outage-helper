import { DatabaseSync } from 'node:sqlite';
import { creditPolicySchema, type CreditPolicy, type PolicySettings } from '@oca/shared';

export function createPolicyStore(path: string, config: CreditPolicy, logInvalid: () => void) {
  const db = new DatabaseSync(path);
  db.exec(
    'CREATE TABLE IF NOT EXISTS policy_settings (scope TEXT PRIMARY KEY, policy TEXT NOT NULL)',
  );
  const get = db.prepare('SELECT policy FROM policy_settings WHERE scope = ?');
  const put = db.prepare('INSERT OR REPLACE INTO policy_settings (scope, policy) VALUES (?, ?)');
  const remove = db.prepare('DELETE FROM policy_settings WHERE scope = ?');
  function read(scope: string): CreditPolicy | undefined {
    const row = get.get(scope);
    if (!row) return undefined;
    try {
      return creditPolicySchema.parse(JSON.parse(String(row.policy)) as unknown);
    } catch {
      logInvalid();
      return undefined;
    }
  }
  return {
    effective(incidentId?: string): PolicySettings {
      const incident = incidentId === undefined ? undefined : read(`incident:${incidentId}`);
      if (incident) return { policy: incident, source: 'incident' };
      return { policy: config, source: 'default' };
    },
    setDefault(policy: CreditPolicy) {
      config = policy;
    },
    save(scope: string, policy: CreditPolicy) {
      put.run(scope, JSON.stringify(policy));
    },
    clear(scope: string) {
      remove.run(scope);
    },
    clearIncidents() {
      db.prepare("DELETE FROM policy_settings WHERE scope LIKE 'incident:%'").run();
    },
    close() {
      db.close();
    },
  };
}
export type PolicyStore = ReturnType<typeof createPolicyStore>;
