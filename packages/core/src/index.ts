import type { AccountCredit, CreditPolicy, CreditResult, IncidentContext } from '@oca/shared';

export * from './money.js';

export type ComputeCredits = (
  context: IncidentContext,
  policy: CreditPolicy,
  now: number,
) => CreditResult;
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

export const computeCredits: ComputeCredits = notImplemented;
export const buildCsv: BuildCsv = notImplemented;
export const buildNoteHtml: BuildNoteHtml = notImplemented;
export const runRef: RunRef = notImplemented;
