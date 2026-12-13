import {
  apiErrorResponseSchema,
  creditPolicySchema,
  healthResponseSchema,
  incidentContextResponseSchema,
  incidentListResponseSchema,
  type ApiErrorResponse,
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

async function get<T>(url: string, schema: { parse: (input: unknown) => T }): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => undefined);
    const parsed = apiErrorResponseSchema.safeParse(body);
    throw new HttpError(response.status, parsed.success ? parsed.data : undefined);
  }
  return schema.parse(await response.json());
}

export const getHealth = () => get('/api/health', healthResponseSchema);
export const getPolicy = () => get('/api/policy', creditPolicySchema);
export const getIncidents = () => get('/api/incidents', incidentListResponseSchema);
export const getIncidentContext = (id: string, fresh = false) =>
  get(
    `/api/incidents/${encodeURIComponent(id)}/context${fresh ? '?fresh=1' : ''}`,
    incidentContextResponseSchema,
  );
