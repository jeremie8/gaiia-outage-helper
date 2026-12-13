import type { IncidentContextResponse } from '@oca/shared';

export function createContextCache(now: () => number = Date.now) {
  const entries = new Map<string, { value: IncidentContextResponse; expiresAt: number }>();
  return {
    get(id: string): IncidentContextResponse | undefined {
      const entry = entries.get(id);
      if (!entry) return undefined;
      if (entry.expiresAt <= now()) {
        entries.delete(id);
        return undefined;
      }
      return entry.value;
    },
    set(id: string, value: IncidentContextResponse): void {
      entries.set(id, { value, expiresAt: now() + 60_000 });
    },
  };
}
