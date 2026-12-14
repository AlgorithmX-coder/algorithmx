/* AI Fluent: the learner's own notes (UAT 12-14, point 21). Plain text,
 * written in the player's Notes drawer or saved from a Learn screen, kept
 * on the learner's account and shown on the Playbook page. Theirs alone:
 * every read and write is scoped to the signed-in learner on the server
 * (app/api/ai-fluent/notes/route.ts). */

export const MAX_NOTE_BODY = 4000;
export const MAX_NOTE_TITLE = 200;
export const MAX_NOTES = 200;

export type NoteSource = "card" | "typed";

export interface NoteRow {
  id: string;
  module: number | null;
  title: string | null;
  body: string;
  source: NoteSource | null;
  createdAt: string;
  updatedAt: string;
}

/* Words only: control characters other than a new line or a tab go (a
 * NUL would not even store), and every note is drawn as text, never HTML. */
export function plainText(s: string): string {
  return s.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "");
}

export const NOTES_FULL = `You have ${MAX_NOTES} notes, the most you can keep. Delete one to save another.`;
export const NOTES_EMPTY = "Nothing saved yet. Write a note, or press Save to my notes on any key card.";
export const NOTE_SAVED = "Saved to your notes.";

/* A key card is one note: the same module and card title, saved from a
 * card, is the same card (the API and the player both check this). */
export function cardNoteSaved(notes: Pick<NoteRow, "module" | "title" | "source">[], module: number, title: string): boolean {
  return notes.some((n) => n.source === "card" && n.module === module && n.title === title);
}

/* Newest first, in groups by module: the group with the newest note
 * leads, and each group keeps newest first. */
export function groupByModule(notes: NoteRow[]): { module: number | null; notes: NoteRow[] }[] {
  const sorted = [...notes].sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  const groups = new Map<number | null, NoteRow[]>();
  for (const n of sorted) {
    const k = n.module ?? null;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(n);
  }
  return [...groups.entries()].map(([module, rows]) => ({ module, notes: rows }));
}

/* A row from the database as the client sees it. */
export function toNoteRow(n: { id: string; module: number | null; title: string | null; body: string; source: string | null; createdAt: Date; updatedAt: Date }): NoteRow {
  return {
    id: n.id,
    module: n.module,
    title: n.title,
    body: n.body,
    source: n.source === "card" || n.source === "typed" ? n.source : null,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}
