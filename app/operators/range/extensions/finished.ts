/* A finished extension, opened again.
 *
 * When a learner finishes, everything they did (the kept values, see keep.tsx)
 * is saved once more under its own unit, "ext-<module>-done", so opening the
 * extension later shows the debrief, the flag and the learner's own note
 * instead of the brief. Accounts that finished before that save existed have
 * nothing stored: they get the same finished screen with the model note, and
 * the screen says so. Pure, so it is tested on its own (finished.test.ts). */

import type { ComposeSlot, ExtensionDef } from "./types";
import type { IndexPicks } from "./marking";

/** The stored form, the same shape as the in-progress save (ExtensionPlayClient). */
export type StoredFinish = { x: 1; k: string };

/** The ResumePoint unit a finished extension's work is kept under. */
export function finishedUnit(moduleNo: number): string {
  return `ext-${moduleNo}-done`;
}

/** The kept values of a finished run, or null when the state is not one
 *  (nothing saved, a broken save, or a place that is not the debrief). */
export function readFinished(state: unknown, stages: number): Record<string, unknown> | null {
  if (!state || typeof state !== "object" || (state as StoredFinish).x !== 1) return null;
  const k = (state as StoredFinish).k;
  if (typeof k !== "string") return null;
  try {
    const keep = JSON.parse(k) as unknown;
    if (!keep || typeof keep !== "object" || Array.isArray(keep)) return null;
    if ((keep as { step?: unknown }).step !== stages + 1) return null;
    return keep as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** Where the note a learner writes is kept: the extension's first compose part. */
export function notePart(ext: ExtensionDef): { key: string; to: string; subject: string; greeting: string; signoff: string; slots: ComposeSlot[] } | null {
  for (let si = 0; si < ext.stages.length; si++) {
    for (const p of ext.stages[si].parts) {
      if (p.kind === "compose") return { key: `s${si}/${p.id}/picks`, to: p.to, subject: p.subject, greeting: p.greeting, signoff: p.signoff, slots: p.slots };
    }
  }
  return null;
}

export type NoteSource = "yours" | "partly" | "model";

/** The finished note: one line per slot. A slot the learner finished with its
 *  right option is theirs; a slot with no saved pick (nothing was kept, or the
 *  slot was added to the job after they finished) shows the model line. A note
 *  only clears when every slot is right, so a full set of picks is the note
 *  they sent. `source` says honestly which it is. */
export function finishedNote(slots: readonly ComposeSlot[], picks: IndexPicks<number> | null | undefined): { lines: string[]; source: NoteSource } {
  let own = 0;
  const lines = slots.map((s, i) => {
    const right = s.options.findIndex((o) => o.correct);
    const p = picks?.[String(i)];
    if (Number.isInteger(p) && p === right) own += 1;
    return s.options[right]?.text ?? "";
  });
  const source: NoteSource = own === slots.length && slots.length > 0 ? "yours" : own > 0 ? "partly" : "model";
  return { lines: lines.filter((t) => t.length > 0), source };
}
