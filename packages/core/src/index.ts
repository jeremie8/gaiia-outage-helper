import type { AccountCredit, CreditResult, IncidentContext } from '@oca/shared';

export { computeCredits } from './credits/compute.js';
export { explainLine } from './credits/explain.js';
export * from './format.js';
export * from './money.js';

export type BuildCsv = (result: CreditResult, context: IncidentContext, runRef: string) => string;
export type BuildNoteHtml = (
  accountCredit: AccountCredit,
  context: IncidentContext,
  runRef: string,
) => string;
export type RunRef = (incidentId: string, runNumber: number) => string;

function notImplemented(): never {
  throw new Error('not implemented');
}

export const buildCsv: BuildCsv = notImplemented;
export const buildNoteHtml: BuildNoteHtml = notImplemented;
export const runRef: RunRef = notImplemented;
