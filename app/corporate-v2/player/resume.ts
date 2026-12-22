import type { ModuleManifest, Phase, ProveItem } from "@/app/ai-cleared/engine/types";
import { drawFinal, shuffle } from "./prove";
import type { V2Screen } from "./screens";

/* Resume for the v2 player: where a returning learner lands, and the Prove
 * attempt they were part way through.
 *
 * Two stores, both already in the schema:
 *  - ModuleProgress (phase + `screen`, the live player's legacy index) is
 *    the register's row and says which phase the learner is in;
 *  - a ResumePoint row (course slug, unit "m<n>") holds the v2 player's own
 *    snapshot: the exact v2 screen (so a split Learn part is kept) and, once
 *    Prove is drawn, which items were drawn, their option order and the
 *    answers given so far. Scores and places only: no free text.
 * The snapshot only ever refines the ModuleProgress place; when the two
 * disagree (content changed, an older save) the row wins. */

/* One drawn Prove item: which bank it came from ("t" the track's own
 * items, "b" the final assessment's shared bank), its index there, the
 * option order for a shuffled choose item, and a short fingerprint of the
 * item so an edited manifest never restores the wrong question. */
export type ProveRef = { s: "t" | "b"; i: number; o?: number[]; h: string };
export type ProveSnap = { refs: ProveRef[]; answers: (string | null)[] };
/* pv: the module's placesVersion when the snapshot was saved (absent on a
 * module that has none, and on every save from before it existed). */
export type CorpSnapshot = { v: 1; at: number; phase: Phase; legacy: number; prove?: ProveSnap; pv?: number };

/* What the live route reads back for a module that is not complete. */
export type ResumeFrom = { phase: Phase; legacy?: number; snap?: CorpSnapshot | null };

export const resumeUnit = (n: number) => `m${n}`;

/* djb2 over the parts of an item that decide its marking. */
export function itemPrint(q: ProveItem): string {
  const text = `${q.kind}|${q.stem}|${q.options.length}|${String(q.answer)}`;
  let h = 5381;
  for (let k = 0; k < text.length; k++) h = ((h << 5) + h + text.charCodeAt(k)) | 0;
  return (h >>> 0).toString(36);
}

function withOrder(q: ProveItem, o: number[] | undefined): ProveItem {
  if (!o || q.kind !== "choose") return q;
  return { ...q, options: o.map((i) => q.options[i]), answer: o.indexOf(q.answer) };
}

/* A permutation that is not `prev`: `perm` itself, or, when it came out
 * the same, `perm` turned by one place (never the same for two or more). */
export function unlike(perm: number[], prev: readonly number[] | undefined): number[] {
  if (!prev || perm.length < 2 || prev.length !== perm.length || perm.some((v, k) => v !== prev[k])) return perm;
  return [...perm.slice(1), perm[0]];
}

/* Cyber Awareness (UAT 12-22): with the options shuffled freely, the right
 * answer could land on the same letter often enough to pass on its own
 * (Module 6: C for the first four items, pass mark 4). On that course the
 * shuffle is drawn again until no letter holds the right answer in more
 * than its fair share of the choose items (five items of three or four
 * options: at most two), and never in as many as the pass mark. Each item
 * is still shuffled at random. AI Cleared and AI Fluent shuffle as before. */
export function spreadsAnswers(manifest: ModuleManifest): boolean {
  return manifest.course === "cyber-awareness" && !!manifest.shuffleOptions;
}

/* The most items any one letter may hold the right answer in. */
export function letterLimit(items: ProveItem[], passMark: number): number {
  const choose = items.flatMap((q) => (q.kind === "choose" ? [q] : []));
  if (!choose.length) return passMark - 1;
  const fewest = Math.min(...choose.map((q) => q.options.length));
  return Math.max(1, Math.min(passMark - 1, Math.ceil(choose.length / fewest)));
}

/* How many items the busiest letter holds the right answer in, with these
 * option orders (undefined: the authored order). */
export function topLetterCount(items: ProveItem[], orders: (number[] | undefined)[]): number {
  const count = new Map<number, number>();
  items.forEach((q, k) => {
    if (q.kind !== "choose") return;
    const o = orders[k];
    const at = o ? o.indexOf(q.answer) : q.answer;
    count.set(at, (count.get(at) ?? 0) + 1);
  });
  return Math.max(0, ...count.values());
}

/* The same draw as prove.ts drawProve (drawFinal, then the option shuffle
 * when the manifest asks for it), kept as references so it can be saved.
 *
 * `previous` is the attempt just failed, given on a retry (Player's Try
 * again). Then the retry is never a replay of it:
 *  - a module's own five come in a different order;
 *  - the final assessment draws the questions not just seen first, from its
 *    spare ones, and comes in a different order;
 *  - an item asked again has its options in a different order.
 * The first attempt is drawn as before. How a pass is marked and stored is
 * not touched. */
export function drawProveRefs(manifest: ModuleManifest, trackProve: ProveItem[], previous?: readonly ProveRef[] | null): { refs: ProveRef[]; items: ProveItem[] } {
  const bank = manifest.final?.bank ?? [];
  const source = (r: ProveRef) => (r.s === "t" ? trackProve : bank)[r.i];
  const last = (previous ?? []).filter((r) => source(r) && itemPrint(source(r)) === r.h);
  const lastOrder = new Map(last.map((r) => [source(r), r.o]));
  let drawn = drawFinal(manifest, trackProve, last.length ? new Set(last.map(source)) : undefined);
  if (last.length) {
    const prevSeq = last.map(source);
    const order = unlike(
      shuffle(drawn.map((_, k) => k)),
      drawn.length === prevSeq.length && drawn.every((q) => prevSeq.includes(q)) ? prevSeq.map((q) => drawn.indexOf(q)) : undefined,
    );
    drawn = order.map((k) => drawn[k]);
  }
  const orderFor = (q: ProveItem) => (manifest.shuffleOptions && q.kind === "choose" && !q.fixedOrder ? unlike(shuffle(q.options.map((_, k) => k)), lastOrder.get(q)) : undefined);
  let orders = drawn.map(orderFor);
  /* Cyber Awareness: the right answers spread over the letters (spreadsAnswers) */
  if (spreadsAnswers(manifest)) {
    const limit = letterLimit(drawn, manifest.passMark);
    let best = { orders, top: topLetterCount(drawn, orders) };
    for (let tries = 0; tries < 200 && best.top > limit; tries++) {
      const next = drawn.map(orderFor);
      const top = topLetterCount(drawn, next);
      if (top < best.top) best = { orders: next, top };
    }
    orders = best.orders;
  }
  const refs = drawn.map<ProveRef>((q, k) => {
    const t = trackProve.indexOf(q);
    const s = t >= 0 ? "t" : "b";
    const i = t >= 0 ? t : bank.indexOf(q);
    const o = orders[k];
    return o ? { s, i, o, h: itemPrint(q) } : { s, i, h: itemPrint(q) };
  });
  return { refs, items: refs.map((r, k) => withOrder(drawn[k], r.o)) };
}

function isPermutation(o: unknown, n: number): o is number[] {
  if (!Array.isArray(o) || o.length !== n) return false;
  const seen = new Set<number>();
  for (const v of o) {
    if (!Number.isInteger(v) || v < 0 || v >= n || seen.has(v)) return false;
    seen.add(v);
  }
  return true;
}

function answerFits(q: ProveItem, a: unknown): a is string | null {
  if (a === null) return true;
  if (typeof a !== "string") return false;
  if (q.kind === "classify") return (q.options as string[]).includes(a);
  const n = Number(a);
  return Number.isInteger(n) && n >= 0 && n < q.options.length;
}

/* A saved Prove attempt turned back into items and answers, or null when
 * anything about it no longer matches the module (then Prove starts again
 * with a fresh draw). */
export function restoreProve(manifest: ModuleManifest, trackProve: ProveItem[], snap: ProveSnap | undefined | null): { refs: ProveRef[]; items: ProveItem[]; answers: (string | null)[] } | null {
  if (!snap || !Array.isArray(snap.refs) || !Array.isArray(snap.answers)) return null;
  const { refs, answers } = snap;
  if (!refs.length || refs.length !== answers.length) return null;
  if (!manifest.final && refs.length !== trackProve.length) return null;
  const bank = manifest.final?.bank ?? [];
  const items: ProveItem[] = [];
  const outRefs: ProveRef[] = [];
  const outAnswers: (string | null)[] = [];
  for (let k = 0; k < refs.length; k++) {
    const r = refs[k];
    if (!r || (r.s !== "t" && r.s !== "b") || !Number.isInteger(r.i)) return null;
    const base = (r.s === "t" ? trackProve : bank)[r.i];
    if (!base || itemPrint(base) !== r.h) return null;
    if (r.o !== undefined && (base.kind !== "choose" || !isPermutation(r.o, base.options.length))) return null;
    const q = withOrder(base, r.o);
    if (!answerFits(q, answers[k])) return null;
    if (r.o && base.kind === "choose" && base.fixedOrder) {
      /* Saved shuffled before the item was marked fixedOrder: back to the
       * authored order, the answer given moved with its option. */
      const a = answers[k];
      outRefs.push({ s: r.s, i: r.i, h: r.h });
      outAnswers.push(a === null ? null : String(r.o[Number(a)]));
      items.push(base);
      continue;
    }
    outRefs.push(r);
    outAnswers.push(answers[k]);
    items.push(q);
  }
  return { refs: outRefs, items, answers: outAnswers };
}

/* A ResumePoint state read from the database, checked for shape. */
export function parseSnapshot(raw: unknown): CorpSnapshot | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Partial<CorpSnapshot>;
  if (s.v !== 1 || !Number.isInteger(s.at) || !Number.isInteger(s.legacy)) return null;
  if (s.phase !== "learn" && s.phase !== "practise" && s.phase !== "prove" && s.phase !== "done") return null;
  const prove = s.prove && typeof s.prove === "object" && Array.isArray(s.prove.refs) && Array.isArray(s.prove.answers) ? s.prove : undefined;
  const pv = Number.isInteger(s.pv) ? (s.pv as number) : undefined;
  return { v: 1, at: s.at as number, phase: s.phase, legacy: s.legacy as number, prove, ...(pv !== undefined ? { pv } : {}) };
}

/* A saved place from before the module's screens last moved. A module
 * that sets placesVersion (screens added or removed in Learn, so the saved
 * numbers now point at different screens) trusts a place only when the
 * snapshot was saved under that version and agrees with the row. Any other
 * place is stale: the learner goes back to the start of the phase they
 * were in, so nobody lands part way into a screen they have not seen, and
 * a phase already passed stays passed. A module without placesVersion
 * keeps the exact place, as before. */
export function isStalePlace(from: ResumeFrom | undefined, placesVersion: number | undefined): boolean {
  if (!from || placesVersion === undefined) return false;
  const snap = from.snap;
  if (!snap || snap.pv !== placesVersion) return true;
  return snap.phase !== from.phase || (from.legacy !== undefined && snap.legacy !== from.legacy);
}

/* The screen a saved (phase, legacy screen) points at. The exact screen
 * when it exists; inside a practice the live player counted several
 * screens, so a number inside one lands on that practice; a number outside
 * the phase (content changed since) lands on the phase's first screen. */
export function screenFor(screens: V2Screen[], phase: Phase, legacy?: number): number {
  const first = screens.findIndex((s) => s.phase === phase);
  if (first < 0) return 0;
  if (legacy === undefined || !Number.isInteger(legacy)) return first;
  let last = first;
  while (last + 1 < screens.length && screens[last + 1].phase === phase) last++;
  const exact = screens.findIndex((s, k) => k >= first && k <= last && s.legacy === legacy);
  if (exact >= 0) return exact;
  const upper = last + 1 < screens.length ? screens[last + 1].legacy : Infinity;
  if (legacy < screens[first].legacy || legacy >= upper) return first;
  let at = first;
  for (let k = first; k <= last; k++) if (screens[k].legacy <= legacy) at = k;
  return at;
}

/* Where a returning learner lands.
 *  - nothing saved, or the module is complete (the route passes nothing):
 *    the first screen, as before;
 *  - Learn or Practise: the exact screen (a split Learn part from the
 *    snapshot when it agrees with the row);
 *  - Prove with the attempt restored: the item they were on, never past
 *    the first unanswered one, so the score always counts every answer;
 *    without it: the first Prove item, with a fresh draw;
 *  - a finished attempt that did not pass (phase "done", not complete): the
 *    result with its Try again when the attempt is restored, else the first
 *    Prove item;
 *  - a stale place (isStalePlace): the start of its phase, and in Prove
 *    the first unanswered item of a restored attempt. */
export function resumeIndex(screens: V2Screen[], from: ResumeFrom | undefined, answers: (string | null)[] | null, placesVersion?: number): number {
  if (!from) return 0;
  if (isStalePlace(from, placesVersion) && from.phase !== "done") {
    const start = screens.findIndex((s) => s.phase === from.phase);
    if (start < 0) return 0;
    if (from.phase !== "prove" || !answers) return start;
    const open = answers.indexOf(null);
    return start + (open < 0 ? answers.length - 1 : open);
  }
  const proveStart = screens.findIndex((s) => s.phase === "prove");
  if (from.phase === "done") {
    const result = screens.findIndex((s) => s.kind === "result");
    if (answers && answers.length && answers.every((a) => a !== null) && result >= 0) return result;
    return Math.max(0, proveStart);
  }
  if (from.phase === "prove") {
    if (proveStart < 0) return 0;
    if (!answers) return proveStart;
    const at = screenFor(screens, "prove", from.legacy);
    const open = answers.indexOf(null);
    const cap = proveStart + (open < 0 ? answers.length - 1 : open);
    return Math.min(at, cap);
  }
  const at = screenFor(screens, from.phase, from.legacy);
  const snap = from.snap;
  if (snap && snap.phase === from.phase && snap.at >= 0 && snap.at < screens.length) {
    const s = screens[snap.at];
    if (s.phase === from.phase && s.legacy === snap.legacy && s.legacy === screens[at].legacy) return snap.at;
  }
  return at;
}

/* Whether the live route takes a returning learner back to their saved
 * place in a module (the ModuleProgress row and the snapshot), or opens it
 * at the start. A module not yet complete: always back to the place. A
 * complete one being gone through again: back to the place too, so a
 * refresh part way through no longer loses the run (UAT 12-22: a refresh
 * on Prove 3 of 5 sent the learner to Learn 1). Once that run reaches its
 * result (phase "done"), the module opens at the start again, as before. */
export function resumesSavedPlace(completed: boolean, phase: Phase): boolean {
  return !completed || phase !== "done";
}

/* The saved Prove attempt worth restoring for this row, if any. A row in
 * Prove takes a snapshot made in Prove; a finished attempt that did not
 * pass also takes one made on its last item (that save can trail the
 * result's). Anywhere else Prove is drawn fresh when reached. */
export function proveToRestore(from: ResumeFrom | undefined): ProveSnap | undefined {
  const snap = from?.snap;
  if (!from || !snap?.prove) return undefined;
  if (from.phase === "prove") return snap.phase === "prove" ? snap.prove : undefined;
  if (from.phase === "done") return snap.phase === "prove" || snap.phase === "done" ? snap.prove : undefined;
  return undefined;
}
