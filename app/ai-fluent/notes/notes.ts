/* AI Fluent: the learner's own notes (UAT 12-14, point 21). Plain text,
 * written in the player's Notes drawer or saved from a Learn screen, kept
 * on the learner's account and shown on the Playbook page. Theirs alone:
 * every read and write is scoped to the signed-in learner on the server
 * (app/api/ai-fluent/notes/route.ts). */

export const MAX_NOTE_BODY = 4000;
export const MAX_NOTE_TITLE = 200;
export const MAX_NOTES = 200;

/* card: saved from a Learn screen or key card; typed: written by the
 * learner; summary: made by "Summarise to notes" from a highlight
 * (Cyber Awareness, hasAiSummary). */
export const NOTE_SOURCES = ["card", "typed", "summary"] as const;
export type NoteSource = (typeof NOTE_SOURCES)[number];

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

/* The courses with notes: AI Fluent, and Cyber Awareness (UAT 12-22, the
 * same Notes drawer and Save to my notes). Each course's notes belong to
 * its own enrolment. Cyber Awareness has no key cards, so there Save to my
 * notes is on every Learn screen but the first. */
export const NOTES_COURSES = ["ai-fluent", "cyber-awareness"] as const;
export type NotesCourse = (typeof NOTES_COURSES)[number];
export function hasNotes(course: string): course is NotesCourse {
  return (NOTES_COURSES as readonly string[]).includes(course);
}
export function savesEveryLearnScreen(course: string): boolean {
  return course === "cyber-awareness";
}
export const NOTES_EMPTY_LEARN = "Nothing saved yet. Write a note, or press Save to my notes on any Learn screen.";
/* "Summarise to notes" (UAT 12-25): highlight lesson text on a Learn
 * screen and the model turns it into a short note, saved like any other.
 * Cyber Awareness only; AI Cleared and AI Fluent are unchanged. */
export function hasAiSummary(course: string): boolean {
  return course === "cyber-awareness";
}
export const SUMMARY_HINT = "Highlight any text in a lesson, then choose Summarise to notes.";
/* The notes API for a course: AI Fluent's address as before, the others
 * name their course. */
export function notesUrl(course: NotesCourse): string {
  return course === "ai-fluent" ? "/api/ai-fluent/notes" : `/api/ai-fluent/notes?course=${course}`;
}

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
    source: (NOTE_SOURCES as readonly string[]).includes(n.source ?? "") ? (n.source as NoteSource) : null,
    createdAt: n.createdAt.toISOString(),
    updatedAt: n.updatedAt.toISOString(),
  };
}
