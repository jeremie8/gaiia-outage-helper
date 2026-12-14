import type { CreditRun } from '@oca/shared';

export interface RunStore {
  listForIncident(incidentId: string): Promise<CreditRun[]>;
  assertHistoryComplete?(incidentId: string): Promise<void>;
  nextRunNumber(incidentId: string): Promise<number>;
  save(run: CreditRun): Promise<void>;
  get(runId: string): Promise<CreditRun | undefined>;
}

export function createNullRunStore(): RunStore {
  return {
    listForIncident() {
      return Promise.resolve([]);
    },
    nextRunNumber() {
      return Promise.resolve(1);
    },
    save() {
      return Promise.resolve();
    },
    get() {
      return Promise.resolve(undefined);
    },
  };
}
