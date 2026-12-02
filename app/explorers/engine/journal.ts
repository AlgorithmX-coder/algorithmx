/**
 * The case journal — a running, kid-plain recap of what each closed skill
 * actually taught, written to the agent's own case file so it survives a
 * reload and can be revisited later. One entry per skill, in skill order;
 * `note` reuses that skill's own `goal` line (already kid-plain, already
 * the single clearest summary of the skill — no separate copy to author
 * or let drift out of sync with the real lesson).
 */
export interface JournalEntry {
  skillN: number;
  title: string;
  note: string;
}

const key = (caseId: string) => `explorers:journal:${caseId}`;

export function loadJournal(caseId: string): JournalEntry[] {
  try {
    const raw = localStorage.getItem(key(caseId));
    if (raw) return JSON.parse(raw) as JournalEntry[];
  } catch {}
  return [];
}

/** Idempotent per skill (a resumed/replayed skill doesn't duplicate its entry). */
export function addJournalEntry(caseId: string, entry: JournalEntry): JournalEntry[] {
  const existing = loadJournal(caseId);
  const next = existing.some((e) => e.skillN === entry.skillN)
    ? existing
    : [...existing, entry].sort((a, b) => a.skillN - b.skillN);
  try {
    localStorage.setItem(key(caseId), JSON.stringify(next));
  } catch {}
  return next;
}

/** A fresh start of the case: its notes start empty again. */
export function clearJournal(caseId: string): JournalEntry[] {
  try {
    localStorage.removeItem(key(caseId));
  } catch {}
  return [];
}

/** Carrying on, on any device: the notes for every skill already finished. */
export function restoreJournal(caseId: string, entries: JournalEntry[]): JournalEntry[] {
  let out = loadJournal(caseId);
  for (const e of entries) out = addJournalEntry(caseId, e);
  return out;
}
