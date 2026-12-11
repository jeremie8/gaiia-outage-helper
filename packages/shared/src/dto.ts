import { z } from 'zod';

export const dataSourceKindSchema = z.enum(['live', 'mock']);
export type DataSourceKind = z.infer<typeof dataSourceKindSchema>;

export const healthResponseSchema = z.object({
  ok: z.literal(true),
  dataSource: dataSourceKindSchema,
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;

export function parseHealthResponse(input: unknown): HealthResponse {
  return healthResponseSchema.parse(input);
}
