import type { ChainTask, ControlKind, ExtensionManifest, ExtensionTask, RateTask, RegisterTask, TreatTask, WriteTask } from "./types";

/* The marking rules for every Extension task kind, and the one-pager built
 * from a learner's answers. Pure functions (no React, no fetch), so each rule
 * is unit tested on its own (marking.test.ts) and the player only draws what
 * these return. Using "Stuck?" never changes a mark. */

/* ---- answers, as the player keeps and saves them ---- */

export type RateAnswer = Record<string, Record<string, number | null>>;
export type RegisterAnswer = {
  picks: Record<string, Record<string, string | null>>;
  place: Record<string, { x: number; y: number } | null>;
};
export type TreatAnswer = Record<string, { treatment: string | null; ticked: string[]; tags: Record<string, ControlKind | null> }>;
export type ChainAnswer = { order: string[]; pick: string | null };
export type WriteAnswer = { text: string; compared: boolean };

export type AnyAnswer = RateAnswer | RegisterAnswer | TreatAnswer | ChainAnswer | WriteAnswer;

/** The part-way save for one extension (ResumePoint course "pro", unit "module-NN-ext"). */
export interface ExtensionSave {
  v: 1;
  /** The task open, 0-based. */
  open: number;
  answers: Record<string, unknown>;
  /** Tasks the learner has checked and passed, in any order. */
  passed: string[];
  /** The reflection: for each question, the options picked, in order. The
   *  last one is the right answer once the question is answered. */
  reflection: ReflectionPicks;
}

export type ReflectionPicks = Record<string, string[]>;

export const emptyExtensionSave = (): ExtensionSave => ({ v: 1, open: 0, answers: {}, passed: [], reflection: {} });

/** A stored save, read defensively: anything malformed is a fresh start. */
export function parseExtensionSave(ext: ExtensionManifest, raw: unknown): ExtensionSave {
  if (!raw || typeof raw !== "object") return emptyExtensionSave();
  const s = raw as Partial<ExtensionSave>;
  const ids = new Set(ext.tasks.map((t) => t.id));
  const open = typeof s.open === "number" && Number.isInteger(s.open) && s.open >= 0 && s.open < ext.tasks.length ? s.open : 0;
  const answers = s.answers && typeof s.answers === "object" ? Object.fromEntries(Object.entries(s.answers).filter(([k]) => ids.has(k))) : {};
  const passed = Array.isArray(s.passed) ? s.passed.filter((p): p is string => typeof p === "string" && ids.has(p)) : [];
  return { v: 1, open, answers, passed: [...new Set(passed)], reflection: parseReflection(ext, s.reflection) };
}

/** Stored reflection picks, kept only where they name a real question and option. */
function parseReflection(ext: ExtensionManifest, raw: unknown): ReflectionPicks {
  if (!raw || typeof raw !== "object") return {};
  const out: ReflectionPicks = {};
  for (const q of ext.reflection) {
    const picks = (raw as Record<string, unknown>)[q.id];
    if (!Array.isArray(picks)) continue;
    const valid = new Set(q.options.map((o) => o.id));
    const kept: string[] = [];
    for (const p of picks) {
      if (typeof p !== "string" || !valid.has(p) || kept.includes(p)) continue;
      kept.push(p);
      if (p === q.answer) break;
    }
    if (kept.length) out[q.id] = kept;
  }
  return out;
}

/** "Task 2 of 5: Build the risk register", for the resume label. */
export function extensionResumeLabel(ext: ExtensionManifest, save: ExtensionSave): string {
  if (tasksDone(ext, save.passed)) {
    const r = reflectionResult(ext, save.reflection);
    return `${ext.title}, reflection: ${r.answered} of ${r.total} answered`;
  }
  const t = ext.tasks[save.open] ?? ext.tasks[0];
  return `${ext.title}, task ${save.open + 1} of ${ext.tasks.length}: ${t.title}`;
}

/** Every task passed (the reflection comes next). */
export function tasksDone(ext: ExtensionManifest, passed: readonly string[]): boolean {
  return ext.tasks.every((t) => passed.includes(t.id));
}

/** Every task passed and every reflection question answered: the extension is finished. */
export function isExtensionFinished(ext: ExtensionManifest, save: Pick<ExtensionSave, "passed" | "reflection">): boolean {
  return tasksDone(ext, save.passed) && reflectionResult(ext, save.reflection).done;
}

/* ---- the reflection ---- */

export interface ReflectionResult {
  total: number;
  /** Questions answered right, after any number of tries. */
  answered: number;
  /** Questions answered right on the first pick. */
  firstTry: number;
  done: boolean;
  questions: Record<string, { picks: string[]; right: boolean; firstTry: boolean }>;
}

export function reflectionResult(ext: ExtensionManifest, picks: ReflectionPicks): ReflectionResult {
  const questions: ReflectionResult["questions"] = {};
  let answered = 0;
  let firstTry = 0;
  for (const q of ext.reflection) {
    const p = picks[q.id] ?? [];
    const right = p.includes(q.answer);
    const first = p[0] === q.answer;
    if (right) answered++;
    if (first) firstTry++;
    questions[q.id] = { picks: p, right, firstTry: first };
  }
  return { total: ext.reflection.length, answered, firstTry, done: answered === ext.reflection.length, questions };
}

/** The picks after choosing `option` on question `qid`. A question answered
 *  right is closed, and an option already tried counts once. */
export function pickReflection(ext: ExtensionManifest, picks: ReflectionPicks, qid: string, option: string): ReflectionPicks {
  const q = ext.reflection.find((x) => x.id === qid);
  if (!q || !q.options.some((o) => o.id === option)) return picks;
  const had = picks[qid] ?? [];
  if (had.includes(q.answer) || had.includes(option)) return picks;
  return { ...picks, [qid]: [...had, option] };
}

/* ---- empty answers ---- */

export function emptyAnswer(task: ExtensionTask): AnyAnswer {
  switch (task.kind) {
    case "rate":
      return Object.fromEntries(task.rows.map((r) => [r.id, Object.fromEntries(task.cols.map((c) => [c.id, null]))])) as RateAnswer;
    case "register":
      return {
        picks: Object.fromEntries(task.items.map((i) => [i.id, Object.fromEntries(task.slots.map((s) => [s.id, null]))])),
        place: Object.fromEntries(task.items.map((i) => [i.id, null])),
      };
    case "treat":
      return Object.fromEntries(task.items.map((i) => [i.id, { treatment: null, ticked: [], tags: {} }])) as TreatAnswer;
    case "chain":
      return { order: [...task.start], pick: null };
    case "write":
      return { text: "", compared: false };
  }
}

/* ---- rate ---- */

export type Mark = "right" | "near" | "off";

export interface RateResult {
  complete: boolean;
  ok: boolean;
  rows: Record<string, { mark: Mark; cells: Record<string, Mark>; problem: "dominant" | "flat" | "far" | null }>;
}

export function markRate(task: RateTask, ans: RateAnswer): RateResult {
  const top = task.scale.length - 1;
  let complete = true;
  const rows: RateResult["rows"] = {};
  for (const r of task.rows) {
    const cells: Record<string, Mark> = {};
    let far = false;
    for (const c of task.cols) {
      const got = ans[r.id]?.[c.id];
      const want = task.answer[r.id][c.id];
      if (got === null || got === undefined) { complete = false; cells[c.id] = "off"; far = true; continue; }
      const d = Math.abs(got - want);
      cells[c.id] = d === 0 ? "right" : d === 1 ? "near" : "off";
      if (d > 1) far = true;
    }
    const dom = task.dominant[r.id] ?? [];
    const domOk = dom.every((c) => ans[r.id]?.[c] === top);
    /* Everything rated at the top says nothing stands out: only right when the answer really is all top. */
    const allTop = task.cols.every((c) => ans[r.id]?.[c.id] === top);
    const answerAllTop = task.cols.every((c) => task.answer[r.id][c.id] === top);
    const flat = allTop && !answerAllTop;
    const problem = far ? "far" : !domOk ? "dominant" : flat ? "flat" : null;
    const mark: Mark = problem ? "off" : Object.values(cells).every((m) => m === "right") ? "right" : "near";
    rows[r.id] = { mark, cells, problem };
  }
  return { complete, ok: complete && Object.values(rows).every((r) => r.mark !== "off"), rows };
}

/* ---- register ---- */

export interface RegisterResult {
  complete: boolean;
  ok: boolean;
  items: Record<string, { slots: Record<string, boolean>; composed: boolean; place: Mark | "none"; topExact: boolean }>;
}

export function markRegister(task: RegisterTask, ans: RegisterAnswer): RegisterResult {
  let complete = true;
  const items: RegisterResult["items"] = {};
  for (const it of task.items) {
    const slots: Record<string, boolean> = {};
    for (const s of task.slots) {
      const got = ans.picks[it.id]?.[s.id] ?? null;
      if (!got) complete = false;
      slots[s.id] = !!got && (it.accept[s.id] ?? []).includes(got);
    }
    const p = ans.place[it.id] ?? null;
    if (!p) complete = false;
    const dist = p ? Math.max(Math.abs(p.x - it.place.x), Math.abs(p.y - it.place.y)) : Infinity;
    const place: Mark | "none" = !p ? "none" : dist === 0 ? "right" : dist === 1 ? "near" : "off";
    const topExact = !it.top || dist === 0;
    items[it.id] = { slots, composed: Object.values(slots).every(Boolean), place, topExact };
  }
  const ok = complete && Object.values(items).every((i) => i.composed && (i.place === "right" || i.place === "near") && i.topExact);
  return { complete, ok, items };
}

/** "A phishing email exploits ... to reach ...", from the learner's own picks. */
export function riskSentence(task: RegisterTask, itemId: string, picks: Record<string, string | null> | undefined): string {
  const it = task.items.find((i) => i.id === itemId);
  if (!it) return "";
  let out = task.sentence.replace("{lead}", it.lead);
  for (const s of task.slots) {
    const opt = s.options.find((o) => o.id === picks?.[s.id]);
    out = out.replace(`{${s.id}}`, opt ? opt.phrase : "...");
  }
  return out;
}

export type Level = "High" | "Medium" | "Low";

/** A square's level: likelihood x impact on a 3 x 3 grid, 1 to 9. */
export function levelFor(p: { x: number; y: number }): { level: Level; score: number } {
  const score = (p.x + 1) * (p.y + 1);
  return { level: score >= 6 ? "High" : score >= 3 ? "Medium" : "Low", score };
}

/* ---- the learner's own ranking ---- */

/** The register's risks in the learner's own order, from their grid:
 *  1. the higher level first (likelihood x impact, the score on the grid);
 *  2. on the same score, the one that would hurt more (higher impact);
 *  3. then the likelier one;
 *  4. then register order (R1 before R2).
 *  A risk not yet on the grid counts as its expected square. */
export function rankRisks(task: RegisterTask, ans: RegisterAnswer | null | undefined): string[] {
  return task.items
    .map((it, i) => ({ id: it.id, i, p: ans?.place?.[it.id] ?? it.place }))
    .sort((a, b) => levelFor(b.p).score - levelFor(a.p).score || b.p.y - a.p.y || b.p.x - a.p.x || a.i - b.i)
    .map((r) => r.id);
}

/** The learner's top risks for a treat task (its `top.count` highest on their own grid). */
export function topRisks(task: TreatTask, reg: RegisterTask | null | undefined, regAns: RegisterAnswer | null | undefined): string[] {
  if (!task.top || !reg) return [];
  return rankRisks(reg, regAns).slice(0, task.top.count);
}

/** Layers an item needs: more when it is one of the learner's top risks. */
export function layersNeeded(task: TreatTask, itemId: string, top: readonly string[]): number {
  const base = task.items.find((i) => i.id === itemId)?.minLayers ?? 1;
  return task.top && top.includes(itemId) ? Math.max(base, task.top.layers) : base;
}

/* ---- treat ---- */

export interface TreatResult {
  complete: boolean;
  ok: boolean;
  items: Record<string, { treatment: boolean; misfits: string[]; wrongTags: string[]; untagged: string[]; layers: number; needed: number; enough: boolean; ok: boolean }>;
}

/** `top`: the learner's top risks (topRisks), which need the extra layers. */
export function markTreat(task: TreatTask, ans: TreatAnswer, top: readonly string[] = []): TreatResult {
  let complete = true;
  const items: TreatResult["items"] = {};
  for (const it of task.items) {
    const a = ans[it.id] ?? { treatment: null, ticked: [], tags: {} };
    if (!a.treatment || a.ticked.length === 0) complete = false;
    const ticked = it.controls.filter((c) => a.ticked.includes(c.id));
    const untagged = ticked.filter((c) => !a.tags[c.id]).map((c) => c.id);
    if (untagged.length) complete = false;
    const misfits = ticked.filter((c) => !c.fits).map((c) => c.id);
    const wrongTags = ticked.filter((c) => c.fits && a.tags[c.id] && a.tags[c.id] !== c.kind).map((c) => c.id);
    const layers = ticked.filter((c) => c.fits && a.tags[c.id] === c.kind).length;
    const treatment = !!a.treatment && it.accept.includes(a.treatment);
    const needed = layersNeeded(task, it.id, top);
    const enough = layers >= needed;
    items[it.id] = { treatment, misfits, wrongTags, untagged, layers, needed, enough, ok: treatment && misfits.length === 0 && wrongTags.length === 0 && untagged.length === 0 && enough };
  }
  return { complete, ok: complete && Object.values(items).every((i) => i.ok), items };
}

/* ---- chain ---- */

export interface ChainResult { complete: boolean; ok: boolean; positions: boolean[]; orderOk: boolean; pickOk: boolean }

export function markChain(task: ChainTask, ans: ChainAnswer): ChainResult {
  const positions = task.steps.map((s, i) => ans.order[i] === s.id);
  const orderOk = positions.every(Boolean) && ans.order.length === task.steps.length;
  const pickOk = ans.pick === task.pick.answer;
  return { complete: ans.pick !== null, ok: orderOk && pickOk, positions, orderOk, pickOk };
}

/* ---- write ---- */

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Bullet points or a pasted list are not an opening written for a manager. */
export function looksLikeList(text: string): boolean {
  const lines = text.split(/\n+/).map((l) => l.trim()).filter(Boolean);
  return lines.filter((l) => /^([-*\u2022]|\d+[.)])\s/.test(l)).length >= 2;
}

export interface WriteResult { words: number; longEnough: boolean; paragraph: boolean; checks: Record<string, boolean>; ok: boolean }

export function markWrite(task: WriteTask, ans: WriteAnswer): WriteResult {
  const words = wordCount(ans.text);
  const lower = ans.text.toLowerCase();
  const checks = Object.fromEntries(task.checks.map((c) => [c.id, c.anyOf.some((w) => lower.includes(w))]));
  const longEnough = words >= task.minWords;
  const paragraph = !looksLikeList(ans.text);
  return { words, longEnough, paragraph, checks, ok: longEnough && paragraph && ans.compared };
}

/* ---- any task ---- */

/** `top`: for a treat task, the learner's top risks (topRisks). */
export function markTask(task: ExtensionTask, ans: unknown, top: readonly string[] = []): { complete: boolean; ok: boolean } {
  const a = (ans ?? emptyAnswer(task)) as AnyAnswer;
  switch (task.kind) {
    case "rate": return markRate(task, a as RateAnswer);
    case "register": return markRegister(task, a as RegisterAnswer);
    case "treat": return markTreat(task, a as TreatAnswer, top);
    case "chain": return markChain(task, a as ChainAnswer);
    case "write": { const r = markWrite(task, a as WriteAnswer); return { complete: r.longEnough && r.paragraph, ok: r.ok }; }
  }
}

/* ---- the one-pager ---- */

export interface OnePager {
  title: string;
  subtitle: string;
  rows: { code: string; risk: string; level: Level; score: number; action: string }[];
  opening: string;
  notes: string[];
}

function taskById<K extends ExtensionTask["kind"]>(ext: ExtensionManifest, id: string, kind: K): Extract<ExtensionTask, { kind: K }> | null {
  const t = ext.tasks.find((x) => x.id === id);
  return t && t.kind === kind ? (t as Extract<ExtensionTask, { kind: K }>) : null;
}

/** The one-page summary, built only from the learner's own answers: their
 *  risk sentences, the level of the square they placed each in, the first
 *  control they chose for it, and their opening. Highest level first. */
export function buildOnePager(ext: ExtensionManifest, answers: Record<string, unknown>): OnePager {
  const d = ext.deliverable;
  const reg = taskById(ext, d.register, "register");
  const treat = taskById(ext, d.treat, "treat");
  const write = taskById(ext, d.opening, "write");
  const regAns = (answers[d.register] as RegisterAnswer | undefined) ?? (reg ? (emptyAnswer(reg) as RegisterAnswer) : { picks: {}, place: {} });
  const treatAns = (answers[d.treat] as TreatAnswer | undefined) ?? {};
  const writeAns = (answers[d.opening] as WriteAnswer | undefined) ?? { text: "", compared: false };

  const rows: OnePager["rows"] = (reg?.items ?? []).map((it) => {
    const p = regAns.place[it.id] ?? it.place;
    const { level, score } = levelFor(p);
    const ti = treat?.items.find((x) => x.id === it.id);
    const ta = treatAns[it.id];
    const first = ti?.controls.find((c) => c.fits && ta?.ticked.includes(c.id));
    return { code: it.code, risk: riskSentence(reg!, it.id, regAns.picks[it.id]), level, score, action: first ? first.action ?? first.label : "" };
  });
  /* The learner's own order (rankRisks), the same one task 3 uses for "your top two". */
  const order = reg ? rankRisks(reg, regAns).map((id) => reg.items.find((i) => i.id === id)?.code) : [];
  rows.sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));

  const notes = [...d.notes];
  if (write) {
    const met = markWrite(write, writeAns).checks[d.topCheck];
    notes.unshift(met ? d.topNote.met : d.topNote.missed);
  }
  return { title: d.title, subtitle: d.subtitle, rows, opening: writeAns.text.trim(), notes };
}
