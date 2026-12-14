import {
  apiErrorResponseSchema,
  resetTestDataResponseSchema,
  approveResponseSchema,
  type ApproveRequest,
  healthResponseSchema,
  policySettingsSchema,
  type CreditPolicy,
  incidentContextResponseSchema,
  incidentListResponseSchema,
  type ApiErrorResponse,
  type TotalsByCurrency,
} from '@oca/shared';

export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: ApiErrorResponse | undefined,
  ) {
    super(`Request failed with status ${status}`);
    this.name = 'HttpError';
  }
}

async function request<T>(
  url: string,
  schema: { parse: (input: unknown) => T },
  init?: RequestInit,
): Promise<T> {
  const response = await fetch(url, init);
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    const parsed = apiErrorResponseSchema.safeParse(body);
    const error = parsed.success ? parsed.data : undefined;
    if (response.status === 409 && error?.error === 'TOTALS_MISMATCH')
      throw new TotalsMismatchError(error.serverTotals);
    if (response.status === 409 && error?.error === 'INCIDENT_NOT_RESOLVED')
      throw new IncidentNotResolvedError();
    throw new HttpError(response.status, error);
  }
  return schema.parse(await response.json());
}

export class TotalsMismatchError extends Error {
  constructor(public readonly serverTotals: TotalsByCurrency) {
    super('Totals changed. Reload the review and try again.');
  }
}

export class IncidentNotResolvedError extends Error {
  constructor() {
    super('This incident is no longer resolved. Reload the review.');
  }
}

export const approve = (incidentId: string, body: ApproveRequest) =>
  request(`/api/incidents/${encodeURIComponent(incidentId)}/approve`, approveResponseSchema, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

export const getHealth = () => request('/api/health', healthResponseSchema);
export const getIncidents = () => request('/api/incidents', incidentListResponseSchema);
export const getIncidentContext = (id: string, fresh = false) =>
  request(
    `/api/incidents/${encodeURIComponent(id)}/context${fresh ? '?fresh=1' : ''}`,
    incidentContextResponseSchema,
  );

export const policyKey = (id?: string) => (id ? ['policy', id] : ['policy', 'settings']);
const policyUrl = (id?: string) =>
  id ? `/api/incidents/${encodeURIComponent(id)}/policy` : '/api/policy';
export const getPolicySettings = (id?: string) =>
  request(id ? policyUrl(id) : '/api/policy/settings', policySettingsSchema);
export const savePolicy = (policy: CreditPolicy, id?: string) =>
  request(policyUrl(id), policySettingsSchema, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(policy),
  });
export const clearPolicy = (id: string) =>
  request(policyUrl(id), policySettingsSchema, { method: 'DELETE' });

export const resetTestData = () =>
  request('/api/test-data/reset', resetTestDataResponseSchema, { method: 'POST' });
