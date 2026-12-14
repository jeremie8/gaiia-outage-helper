import type { IncidentContext, IncidentContextResponse, IncidentSummary } from '@oca/shared';

export interface DataSource {
  listIncidents(options?: { strict?: boolean }): Promise<IncidentSummary[]>;
  getIncidentContext(
    incidentId: string,
  ): Promise<IncidentContext & Partial<Pick<IncidentContextResponse, 'warnings'>>>;
  listAccountNotes(accountId: string): Promise<{ id: string; content: string }[]>;
  deleteAccountNote(accountId: string, noteId: string): Promise<void>;
  createAccountNote(accountId: string, html: string): Promise<{ id: string }>;
}

export type DataSourceErrorCode = 'INCIDENT_NOT_FOUND' | 'ACCOUNT_NOT_FOUND' | 'INVALID_DATA';

export class DataSourceError extends Error {
  readonly code: DataSourceErrorCode;

  constructor(code: DataSourceErrorCode, message: string) {
    super(message);
    this.name = 'DataSourceError';
    this.code = code;
  }
}
