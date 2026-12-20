import type { ModuleManifest, ProveItem } from "@/app/ai-cleared/engine/types";

/* Prove helpers for the v2 player. The draw, the option shuffle and the
 * marking are the live player's, unchanged. None of them is exported from
 * app/ai-cleared/engine/ClearedPlayer.tsx (which must not be edited), so
 * they are copied here word for word; the source line is named on each. */

/* Copied from ClearedPlayer.tsx line 237 (shuffle). */
export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Items not in `avoid` first, each part keeping its shuffled order: a
 * retake draws the questions it has not just seen while there are any. */
function freshFirst(items: ProveItem[], avoid?: ReadonlySet<ProveItem>): ProveItem[] {
  if (!avoid?.size) return items;
  return [...items.filter((q) => !avoid.has(q)), ...items.filter((q) => avoid.has(q))];
}

/* Copied from ClearedPlayer.tsx line 248 (drawFinal). The final assessment
 * draw: `fromTrack` from the track's own bank, the rest from the shared
 * bank spread across the modules it is tagged with. `avoid` (an addition:
 * the last attempt's items) puts the questions not just seen first, so a
 * retake uses the spare ones; the spread across modules is unchanged. */
export function drawFinal(manifest: ModuleManifest, trackProve: ProveItem[], avoid?: ReadonlySet<ProveItem>): ProveItem[] {
  const f = manifest.final;
  if (!f) return trackProve;
  const fromTrack = freshFirst(shuffle(trackProve), avoid).slice(0, f.fromTrack);
  const groups = new Map<number, ProveItem[]>();
  for (const item of freshFirst(shuffle(f.bank), avoid)) {
    const k = item.from ?? 0;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(item);
  }
  /* The modules every draw must include (final.always) go first, so the
   * first round takes one item from each of them (an addition to the
   * original, for AI Cleared Modules 6 and 7). */
  const must = (f.always ?? []).filter((k) => groups.has(k));
  const keys = [...shuffle(must), ...shuffle([...groups.keys()].filter((k) => !must.includes(k)))];
  const shared: ProveItem[] = [];
  const need = f.draw - fromTrack.length;
  let round = 0;
  while (shared.length < need && round < 20) {
    for (const k of keys) {
      const g = groups.get(k)!;
      if (g[round] && shared.length < need) shared.push(g[round]);
    }
    round++;
  }
  return shuffle([...fromTrack, ...shared]);
}

/* Copied from ClearedPlayer.tsx line 275 (shuffleChoices). Each choose
 * item's options in a fresh random order, the answer index moved with its
 * option. Only for a manifest that asks (shuffleOptions); called from
 * state initialisers and the retry, never from a memo. Unlike the
 * original, an item marked fixedOrder (a scale) keeps its authored order. */
export function shuffleChoices(items: ProveItem[]): ProveItem[] {
  return items.map((q) => {
    if (q.kind !== "choose" || q.fixedOrder) return q;
    const order = shuffle(q.options.map((_, i) => i));
    return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  });
}

/* The prove set for one attempt, as ClearedPlayer.tsx line 536 (drawProve)
 * builds it. */
export function drawProve(manifest: ModuleManifest, trackProve: ProveItem[]): ProveItem[] {
  const drawn = drawFinal(manifest, trackProve);
  return manifest.shuffleOptions ? shuffleChoices(drawn) : drawn;
}

/* A deterministic stand-in of the same length as a draw, for the server
 * render and the first client render, before the real draw. Never shown:
 * the player hides Prove items until drawn. */
export function stableProve(manifest: ModuleManifest, trackProve: ProveItem[]): ProveItem[] {
  const f = manifest.final;
  if (!f) return trackProve;
  return [...trackProve.slice(0, f.fromTrack), ...f.bank.slice(0, Math.max(0, f.draw - Math.min(f.fromTrack, trackProve.length)))];
}

/* An answer is held as a string, as in ClearedPlayer.tsx line 665: the
 * class letter for a classify item, the option index for a choose item. */
export function isRight(q: ProveItem, a: string | null): boolean {
  if (a === null) return false;
  return q.kind === "classify" ? a === q.answer : Number(a) === q.answer;
}

/* Correct count and pass, as ClearedPlayer.tsx lines 666-670. */
export function scoreProve(items: ProveItem[], answers: (string | null)[], passMark: number): { correct: number; passed: boolean } {
  const correct = answers.filter((a, i) => isRight(items[i], a)).length;
  return { correct, passed: correct >= passMark };
}
