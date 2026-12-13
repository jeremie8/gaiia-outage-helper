export function selectApprovalNotes<T extends { content: string }>(notes: readonly T[]): T[] {
  return notes.filter(
    (note) =>
      note.content.includes('[JV-POC] Outage credit approved') && note.content.includes('Ref: OC-'),
  );
}

export function noteRef(content: string): string {
  return content.match(/Ref: OC-[^\s<]*/)?.[0] ?? 'Ref: OC-';
}
