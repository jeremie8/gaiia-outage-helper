import { parseHealthResponse, type HealthResponse } from '@oca/shared';

export async function getHealth(): Promise<HealthResponse> {
  const res = await fetch('/api/health');
  if (!res.ok) throw new Error(`GET /api/health failed with ${res.status}`);
  return parseHealthResponse(await res.json());
}
