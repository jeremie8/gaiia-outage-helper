import { creditRunSchema } from '@oca/shared';

export async function getRun(id: string) {
  const response = await fetch(`/api/runs/${encodeURIComponent(id)}`);
  if (!response.ok) throw new Error('Could not load this run.');
  return creditRunSchema.parse(await response.json());
}
