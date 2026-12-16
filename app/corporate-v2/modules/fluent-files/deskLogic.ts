import type { FileDeskFile, FileDeskPractise } from "@/app/ai-cleared/engine/types";

/* The AI Fluent library's file desk (`fileDesk`, module 103): the pure
 * parts. One pile per file, final once made, marked at once; then one
 * choice for the first line of the request. Nothing is scored on the
 * record: the desk only unlocks the next practice, as the bins do. */

export type DeskPicks = Record<string, string>;
export type DeskTone = "ok" | "warn" | "crit";

/* The pile that means "this does not go in". */
export const LEAVE = "leave";

export function pileLabel(p: Pick<FileDeskPractise, "piles">, id: string): string {
  return p.piles.find((x) => x.id === id)?.label ?? id;
}

/* The verdict on one pile: the heading says what was right or what the
 * file really is, the body is the file's own reason. Sending a file that
 * must stay out is crit; any other miss is warn. */
export function deskVerdict(p: Pick<FileDeskPractise, "piles">, f: FileDeskFile, pick: string): { tone: DeskTone; title: string; body: string } {
  const right = pileLabel(p, f.pile);
  if (pick === f.pile) return { tone: "ok", title: `Right: ${right}.`, body: f.why };
  const mine = pileLabel(p, pick);
  const tone: DeskTone = f.pile === LEAVE ? "crit" : "warn";
  const title = f.trap ? `It looks like “${mine}”, but it is “${right}”.` : `Not “${mine}”. This one is “${right}”.`;
  return { tone, title, body: f.why };
}

/* How the desk went: how many are on a pile, how many rightly, and the
 * lookalikes that caught the learner. */
export function deskScore(p: Pick<FileDeskPractise, "files">, picks: DeskPicks): { sorted: number; right: number; total: number; trapsMissed: FileDeskFile[] } {
  const total = p.files.length;
  let sorted = 0;
  let right = 0;
  const trapsMissed: FileDeskFile[] = [];
  for (const f of p.files) {
    const k = picks[f.id];
    if (k === undefined) continue;
    sorted++;
    if (k === f.pile) right++;
    else if (f.trap) trapsMissed.push(f);
  }
  return { sorted, right, total, trapsMissed };
}

/* The files the learner is sending (any pile but "leave it out"), in desk
 * order: the set the first line is written for. */
export function deskSet(p: Pick<FileDeskPractise, "files">, picks: DeskPicks): FileDeskFile[] {
  return p.files.filter((f) => picks[f.id] !== undefined && picks[f.id] !== LEAVE);
}

/* The right set: every file whose right pile is not "leave it out". */
export function rightSet(p: Pick<FileDeskPractise, "files">): FileDeskFile[] {
  return p.files.filter((f) => f.pile !== LEAVE);
}

/* One state per dot on the strip: not yet, right, or wrong. */
export function deskDot(p: Pick<FileDeskPractise, "files">, picks: DeskPicks, i: number): "todo" | "ok" | "no" {
  const f = p.files[i];
  const k = f ? picks[f.id] : undefined;
  if (k === undefined) return "todo";
  return k === f.pile ? "ok" : "no";
}

/* The coach's Next on step i, where the files are 0..n-1 and n is the
 * first line. */
export function deskNextLabel(i: number, n: number, after: string): string {
  if (i < n - 1) return "Next file";
  if (i === n - 1) return "Choose the first line";
  return after;
}

/* The verdict on the first line. */
export function askVerdict(p: Pick<FileDeskPractise, "ask">, i: number): { tone: DeskTone; title: string; body: string } | null {
  const o = p.ask.options[i];
  if (!o) return null;
  return o.right ? { tone: "ok", title: "Right.", body: o.why } : { tone: "warn", title: "Not that one.", body: o.why };
}
