import type { ChainTask, ClassifyTask, ControlKind, ExtensionManifest, ExtensionTask, RateTask, RegisterTask, SectionLine, TreatTask, WriteCheck, WriteTask } from "./types";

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
/** Per item, per field: the option picked, or null. */
export type ClassifyAnswer = Record<string, Record<string, string | null>>;

export type AnyAnswer = RateAnswer | RegisterAnswer | TreatAnswer | ChainAnswer | WriteAnswer | ClassifyAnswer;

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
  return { v: 1, open, answers: fillAdded(ext, answers, passed), passed: [...new Set(passed)], reflection: parseReflection(ext, s.reflection) };
}

/** An item added to a classify task after a learner had passed it takes its
 *  right answer, so their finished task and one-pager stay whole. A task not
 *  yet passed is left alone: the new item is simply still to answer. */
function fillAdded(ext: ExtensionManifest, answers: Record<string, unknown>, passed: readonly string[]): Record<string, unknown> {
  const out = { ...answers };
  for (const t of ext.tasks) {
    if (t.kind !== "classify" || !passed.includes(t.id)) continue;
    const had = out[t.id];
    if (!had || typeof had !== "object") continue;
    const added = t.items.filter((it) => !(it.id in had));
    if (added.length) out[t.id] = { ...had, ...Object.fromEntries(added.map((it) => [it.id, Object.fromEntries(t.fields.map((f) => [f.id, it.accept[f.id][0]]))])) };
  }
  return out;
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

/** Where to pick up on coming back: if the task left open was already
 *  passed, the next one not yet passed opens instead (finished tasks stay
 *  closed). Everything else in the save is kept as it was. */
export function resumeAt(ext: ExtensionManifest, save: ExtensionSave): ExtensionSave {
  if (tasksDone(ext, save.passed)) return save;
  const current = ext.tasks[save.open];
  if (current && !save.passed.includes(current.id)) return save;
  const next = ext.tasks.findIndex((t) => !save.passed.includes(t.id));
  return next === -1 || next === save.open ? save : { ...save, open: next };
}

/** What a returning learner is brought to: the finished one-pager, the
 *  reflection, the task to carry on with, or nothing (a fresh start stays at
 *  the top, with the brief). */
export function returnTarget(ext: ExtensionManifest, save: ExtensionSave): { kind: "done" } | { kind: "reflection" } | { kind: "task"; id: string } | null {
  if (isExtensionFinished(ext, save)) return { kind: "done" };
  if (tasksDone(ext, save.passed)) return { kind: "reflection" };
  const t = ext.tasks[save.open];
  if (!t) return null;
  const started = save.passed.length > 0 || Object.keys(save.answers).length > 0;
  return started ? { kind: "task", id: t.id } : null;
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
    case "classify":
      return Object.fromEntries(task.items.map((i) => [i.id, Object.fromEntries(task.fields.map((f) => [f.id, null]))])) as ClassifyAnswer;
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

/** A rate table's on-screen words: the task's own, else Module 1's, word for word. */
export function rateWords(task: RateTask): { label: string; rowHead: string; dominant: string; flat: string; note: string } {
  return {
    label: task.words?.label ?? "Impact if each is lost \u00b7 low, medium or high",
    rowHead: task.words?.rowHead ?? "Asset",
    dominant: task.words?.dominant ?? "The pillar that matters most here should be High.",
    flat: task.words?.flat ?? "If everything is High, nothing stands out. Which pillar matters most?",
    note: task.words?.note ?? "L = low, M = medium, H = high. One step either way counts as close enough, except for the pillar that matters most to each asset: that one must be High.",
  };
}

/** The checked line under one row of a rate table. `why` says whether the
 *  row's reason should follow (only once it counts). Module 1 (no `words`)
 *  keeps its one line for a blank or far row; a task with its own words
 *  names what is blank, or which column is two steps out. */
export function rateLine(task: RateTask, res: RateResult, ans: RateAnswer, rowId: string): { mark: Mark | "blank"; text: string; why: boolean } {
  const row = res.rows[rowId];
  const r = task.rows.find((x) => x.id === rowId);
  if (!row || !r) return { mark: "off", text: "", why: false };
  if (row.mark === "right") return { mark: "right", text: "Spot on. ", why: true };
  if (row.mark === "near") return { mark: "near", text: "Close enough. ", why: true };
  const w = rateWords(task);
  if (row.problem === "far" && task.words) {
    const blank = task.cols.filter((c) => ans[rowId]?.[c.id] === null || ans[rowId]?.[c.id] === undefined);
    if (blank.length === task.cols.length) return { mark: "blank", text: `Not answered yet: rate ${r.short ?? r.label} in every column.`, why: false };
    if (blank.length) return { mark: "blank", text: `Not finished: rate ${r.short ?? r.label} for ${listCodes(blank.map((c) => c.label))}.`, why: false };
    const far = task.cols.filter((c) => row.cells[c.id] === "off").map((c) => c.label);
    return { mark: "off", text: `${listCodes(far)} ${far.length > 1 ? "are" : "is"} two steps out. ${task.words.far ?? ""}`.trim(), why: false };
  }
  if (row.problem === "dominant") return { mark: "off", text: w.dominant, why: false };
  if (row.problem === "flat") return { mark: "off", text: w.flat, why: false };
  return { mark: "off", text: "At least one rating is unset or two steps out.", why: false };
}

/* ---- register ---- */

export interface RegisterResult {
  complete: boolean;
  ok: boolean;
  /** `blank`: the slots (weakness, asset) still to choose for that item.
   *  `reorders`: one square out, but it changes which items come first (the task's `first`), so its place is "off". */
  items: Record<string, { slots: Record<string, boolean>; blank: string[]; composed: boolean; place: Mark | "none"; topExact: boolean; reorders: boolean }>;
}

export function markRegister(task: RegisterTask, ans: RegisterAnswer): RegisterResult {
  let complete = true;
  const items: RegisterResult["items"] = {};
  for (const it of task.items) {
    const slots: Record<string, boolean> = {};
    const blank: string[] = [];
    for (const s of task.slots) {
      const got = ans.picks[it.id]?.[s.id] ?? null;
      if (!got) { complete = false; blank.push(s.id); }
      slots[s.id] = !!got && (it.accept[s.id] ?? []).includes(got);
    }
    const p = ans.place[it.id] ?? null;
    if (!p) complete = false;
    const dist = p ? Math.max(Math.abs(p.x - it.place.x), Math.abs(p.y - it.place.y)) : Infinity;
    const place: Mark | "none" = !p ? "none" : dist === 0 ? "right" : dist === 1 ? "near" : "off";
    const topExact = !it.top || dist === 0;
    items[it.id] = { slots, blank, composed: Object.values(slots).every(Boolean), place, topExact, reorders: false };
  }
  const first = task.first?.ids ?? [];
  if (first.length && Object.values(items).every((i) => (i.place === "right" || i.place === "near") && i.topExact)) {
    const ranked = rankRisks(task, ans);
    if (first.some((id, i) => ranked[i] !== id)) {
      const last = Math.max(...first.map((id) => ranked.indexOf(id)));
      for (const id of ranked.slice(0, last + 1)) if (items[id].place === "near") items[id] = { ...items[id], place: "off", reorders: true };
    }
  }
  const ok = complete && Object.values(items).every((i) => i.composed && (i.place === "right" || i.place === "near") && i.topExact);
  return { complete, ok, items };
}

/** A register's on-screen words: the task's own, else Module 1's, word for word. */
export function registerWords(task: RegisterTask): { compose: string; lead: string; misfit: string; needs: string } {
  return {
    compose: task.words?.compose ?? "Write each risk \u00b7 threat + weakness + asset",
    lead: task.words?.lead ?? "Threat",
    misfit: task.words?.misfit ?? "That weakness or asset does not fit this threat. Check the site notes.",
    needs: task.words?.needs ?? "a weakness, an asset and a square on the grid",
  };
}

/** "the weakness it uses and the asset it reaches", from the slot labels. */
function slotWords(task: RegisterTask, ids: string[]): string {
  const words = ids.map((id) => {
    const label = task.slots.find((s) => s.id === id)?.label ?? id;
    return `the ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
  });
  return words.join(" and ");
}

/** The checked line under one risk of the register: what is still blank, what
 *  does not fit, or how its square compares. `why` says whether the risk's
 *  reason should follow (only once it counts). */
export function registerLine(task: RegisterTask, res: RegisterResult, itemId: string): { mark: Mark; text: string; why: boolean } {
  const r = res.items[itemId];
  if (!r) return { mark: "off", text: "", why: false };
  if (r.blank.length) {
    const then = r.place === "none" ? " Then place it on the grid." : "";
    return { mark: "off", text: `Not finished: choose ${slotWords(task, r.blank)}.${then}`, why: false };
  }
  if (!r.composed) return { mark: "off", text: task.items.find((i) => i.id === itemId)?.misfit ?? registerWords(task).misfit, why: false };
  if (r.place === "none") return { mark: "off", text: "Not on the grid yet: drag it into a square, or tap it and then a square.", why: false };
  if (r.reorders && task.first) return { mark: "off", text: task.first.line, why: false };
  if (r.place === "off") return { mark: "off", text: "More than one square out. Ask how easy it is to reach, and what it reaches.", why: false };
  if (!r.topExact) return { mark: "off", text: "This is your top risk, so it needs its exact square: the easiest to reach and the worst if it happens.", why: false };
  return r.place === "right" ? { mark: "right", text: "Spot on. ", why: true } : { mark: "near", text: "Near: one square out, which counts. ", why: true };
}

/** "R2 and R4", "R1, R2 and R3". */
function listCodes(codes: string[]): string {
  return codes.length <= 1 ? codes.join("") : `${codes.slice(0, -1).join(", ")} and ${codes[codes.length - 1]}`;
}

export const NOT_YET_DEFAULT = "Look at the lines marked above, change what you need, then check again. \u201cStuck?\u201d below helps one step at a time.";

/** The "Not yet" line after a check that did not pass. It names what is left
 *  blank before anything else, so an empty answer is never called wrong. */
export function notYetLine(task: ExtensionTask, ans: unknown): string {
  const a = (ans ?? emptyAnswer(task)) as AnyAnswer;
  if (task.kind === "rate" && task.words) {
    const ra = a as RateAnswer;
    const open = task.rows.filter((r) => task.cols.some((c) => ra[r.id]?.[c.id] === null || ra[r.id]?.[c.id] === undefined)).map((r) => r.short ?? r.label);
    if (open.length) {
      const many = open.length > 1;
      const list = listCodes(open);
      return `${list.charAt(0).toUpperCase()}${list.slice(1)} still ${many ? "have" : "has"} a rating left blank. Rate every column, then check again.`;
    }
  }
  if (task.kind === "register") {
    const res = markRegister(task, a as RegisterAnswer);
    const open = task.items.filter((it) => res.items[it.id].blank.length > 0 || res.items[it.id].place === "none").map((it) => it.code);
    if (open.length) {
      const many = open.length > 1;
      return `${listCodes(open)} ${many ? "are" : "is"} not finished yet: each risk needs ${registerWords(task).needs}. Finish ${many ? "them" : "it"}, then check again.`;
    }
  }
  if (task.kind === "chain") {
    const res = markChain(task, a as ChainAnswer);
    const pick = (a as ChainAnswer).pick;
    const w = chainWords(task);
    if (!pick) {
      return res.orderOk
        ? `The order is right. The only thing missing is the ${w.noun}: ${w.cue}, then check again.`
        : `The steps marked red are in the wrong place, and no ${w.noun} is picked yet. Fix the order, pick ${w.aNoun}, then check again.`;
    }
    if (res.orderOk && !res.pickOk) return `The order is right. The ${w.noun} you picked ${w.wrongLine}: read why above, then try another.`;
    if (!res.orderOk && res.pickOk) return `The ${w.noun} is right. The steps marked red are in the wrong place: move them, then check again.`;
  }
  if (task.kind === "classify") {
    const res = markClassify(task, a as ClassifyAnswer);
    const open = task.items.filter((it) => res.items[it.id].blank.length > 0).map((it) => itemName(it));
    if (open.length) {
      const many = open.length > 1;
      const list = listCodes(open);
      return `${list.charAt(0).toUpperCase()}${list.slice(1)} still ${many ? "have" : "has"} a choice left blank. Make every choice, then check again.`;
    }
    const wrong = task.items.reduce((n, it) => n + res.items[it.id].wrong.length, 0);
    if (wrong > 0) {
      return wrong === 1
        ? "One choice does not fit yet: read the line under it, change it, then check again. \u201cStuck?\u201d below helps one step at a time."
        : `${countWord(wrong)} choices do not fit yet: read the line under each, change them, then check again. \u201cStuck?\u201d below helps one step at a time.`;
    }
  }
  return NOT_YET_DEFAULT;
}

/** A title as the end of a sentence: a full stop, unless it already ends in one, or in "?" or "!". */
export function endSentence(s: string): string {
  return /[.?!]$/.test(s.trim()) ? s.trim() : `${s.trim()}.`;
}

/** What the one-pager's opening is called: "Opening", unless the extension names it. */
export function openingHead(ext: ExtensionManifest): string {
  return ext.deliverable.openingHead ?? "Opening";
}

/** The note beside the last task's button: a whole instruction from the start. */
export function writeNote(ext: ExtensionManifest, ready: boolean): string {
  return ready ? "Now compare it with the model answer." : `Write the ${openingHead(ext).toLowerCase()}, then compare it with the model answer.`;
}

/** "Two", "Three" ... for a count in a sentence; figures past ten. */
export function countWord(n: number): string {
  const w = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"][n];
  return w ?? String(n);
}

/* ---- classify ---- */

/** A classify item's name in a sentence: "port 23", "passwords.xlsx". */
function itemName(it: ClassifyTask["items"][number]): string {
  return it.short ?? it.label;
}

export type FieldMark = "right" | "off" | "blank";

export interface ClassifyResult {
  complete: boolean;
  ok: boolean;
  /** Per item: each field's mark, the fields still blank, and the fields picked wrongly. */
  items: Record<string, { fields: Record<string, FieldMark>; blank: string[]; wrong: string[]; ok: boolean }>;
}

export function markClassify(task: ClassifyTask, ans: ClassifyAnswer): ClassifyResult {
  let complete = true;
  const items: ClassifyResult["items"] = {};
  for (const it of task.items) {
    const fields: Record<string, FieldMark> = {};
    const blank: string[] = [];
    const wrong: string[] = [];
    for (const f of task.fields) {
      const got = ans[it.id]?.[f.id] ?? null;
      if (!got) { complete = false; blank.push(f.id); fields[f.id] = "blank"; continue; }
      const right = (it.accept[f.id] ?? []).includes(got);
      fields[f.id] = right ? "right" : "off";
      if (!right) wrong.push(f.id);
    }
    items[it.id] = { fields, blank, wrong, ok: blank.length === 0 && wrong.length === 0 };
  }
  return { complete, ok: complete && Object.values(items).every((i) => i.ok), items };
}

/** Why one pick does not fit: the item's note for that option, else the item's line for that field, else the field's. */
export function classifyNote(task: ClassifyTask, itemId: string, fieldId: string, optionId: string): string {
  const it = task.items.find((i) => i.id === itemId);
  const f = task.fields.find((x) => x.id === fieldId);
  return it?.notes?.[fieldId]?.[optionId] ?? it?.miss?.[fieldId] ?? f?.miss ?? "";
}

/** The checked line under one item: what is still blank (never called wrong),
 *  why each wrong pick does not fit, or the reason once it is all right. */
/** One line under an item card. `parts` holds the same text split per field (label, note), so the player can show each on its own line; `text` joins them. */
export type ClassifyLine = { mark: "right" | "off" | "blank"; text: string; why: string; parts: { label?: string; text: string }[] };

export function classifyLine(task: ClassifyTask, res: ClassifyResult, ans: ClassifyAnswer, itemId: string): ClassifyLine {
  const it = task.items.find((i) => i.id === itemId);
  const r = res.items[itemId];
  if (!it || !r) return { mark: "off", text: "", why: "", parts: [] };
  if (r.ok) return { mark: "right", text: "Right. ", why: it.why, parts: [{ text: "Right. " }] };
  const parts: { label?: string; text: string }[] = [];
  if (r.blank.length) {
    const names = listCodes(r.blank.map((id) => task.fields.find((f) => f.id === id)?.name ?? id));
    parts.push({ text: r.blank.length === task.fields.length ? `Not answered yet: choose ${names} for ${itemName(it)}.` : `Not finished: choose ${names} for ${itemName(it)}.` });
  }
  const labelled = task.fields.length > 1;
  for (const fid of r.wrong) {
    const f = task.fields.find((x) => x.id === fid);
    const note = classifyNote(task, itemId, fid, ans[itemId]?.[fid] ?? "");
    /* A label asked as a question ("Run it like that?") leads its reason without the question mark. */
    parts.push(labelled && f ? { label: f.label.replace(/\?$/, ""), text: note } : { text: note });
  }
  return { mark: r.wrong.length ? "off" : "blank", text: parts.map((x) => (x.label ? `${x.label}: ${x.text}` : x.text)).join(" "), why: "", parts };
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

export const CHAIN_ORDER_LABEL = "The easiest attack path \u00b7 first step at the top";

/** How a chain task's lines name what is picked: Module 1's wording unless the task sets its own. */
export function chainWords(task: ChainTask): { orderLabel: string; noun: string; aNoun: string; cue: string; wrongLine: string } {
  const noun = task.pick.noun ?? "control";
  return {
    orderLabel: task.orderLabel ?? CHAIN_ORDER_LABEL,
    noun,
    aNoun: `${/^[aeiou]/i.test(noun) ? "an" : "a"} ${noun}`,
    cue: task.pick.cue ?? "pick the one that breaks the chain",
    wrongLine: task.pick.wrongLine ?? "does not break the chain for certain",
  };
}

export function markChain(task: ChainTask, ans: ChainAnswer): ChainResult {
  /* Marked against whichever right order the learner's is closest to. */
  const compare = (order: string[]) => order.map((id, i) => ans.order[i] === id);
  const hits = (p: boolean[]) => p.filter(Boolean).length;
  const positions = [task.steps.map((s) => s.id), ...(task.also ?? [])].map(compare).reduce((best, p) => (hits(p) > hits(best) ? p : best));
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

/** Why a long-enough opening still does not read as one, checked without any
 *  AI: one word over and over, too few different real words, or nothing from
 *  the scenario in it. */
export type WriteIssue = "repeats" | "variety" | "scenario";

/** Lower-case words, keeping inner apostrophes and hyphens ("don't", "x-ray"). */
function wordsOf(text: string): string[] {
  return text.toLowerCase().replace(/\u2019/g, "'").match(/[a-z0-9]+(?:['-][a-z0-9]+)*/g) ?? [];
}

export function writeIssue(task: WriteTask, text: string): WriteIssue | null {
  const words = wordsOf(text);
  if (words.length === 0) return null;
  const counts = new Map<string, number>();
  for (const w of words) counts.set(w, (counts.get(w) ?? 0) + 1);
  /* Natural writing repeats "the" or "login" a few times, never a third of the text. */
  const most = Math.max(...counts.values());
  if (most > Math.max(4, Math.ceil(words.length * 0.3))) return "repeats";
  /* Real words: three letters or more, with a vowel, so "a a a" or "sdfg hjkl" do not count. */
  const real = new Set(words.filter((w) => w.length >= 3 && /[aeiouy]/.test(w)));
  if (real.size < (task.minDistinct ?? Math.ceil(task.minWords / 2))) return "variety";
  if (task.mention) {
    const lower = ` ${words.join(" ")} `;
    if (!task.mention.anyOf.some((m) => lower.includes(m))) return "scenario";
  }
  return null;
}

/** What the word count line says while the opening is not ready to compare. */
export function writeIssueLine(task: WriteTask, issue: WriteIssue): string {
  if (issue === "repeats") return "the same word comes up too often: write it in your own sentences";
  if (issue === "variety") return "use more of your own words, so it reads as two real sentences";
  return task.mention?.hint ?? "say which risk you mean";
}

/** The learner's text as the check patterns read it: lower case, straight
 *  quotes, hyphens as spaces, one space between words. */
export function plainText(text: string): string {
  return text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[-\u2010-\u2015]/g, " ").replace(/\s+/g, " ").trim();
}

/** Whether an opening makes one of the model answer's points. */
export function meetsCheck(check: WriteCheck, text: string): boolean {
  if (check.match) {
    const plain = plainText(text);
    return check.match.every((m) => m.test(plain));
  }
  const lower = text.toLowerCase();
  return (check.anyOf ?? []).some((w) => lower.includes(w));
}

export interface WriteResult { words: number; longEnough: boolean; paragraph: boolean; issue: WriteIssue | null; ready: boolean; checks: Record<string, boolean>; ok: boolean }

export function markWrite(task: WriteTask, ans: WriteAnswer): WriteResult {
  const words = wordCount(ans.text);
  const checks = Object.fromEntries(task.checks.map((c) => [c.id, meetsCheck(c, ans.text)]));
  const longEnough = words >= task.minWords;
  const paragraph = !looksLikeList(ans.text);
  const issue = writeIssue(task, ans.text);
  const ready = longEnough && paragraph && !issue;
  return { words, longEnough, paragraph, issue, ready, checks, ok: ready && ans.compared };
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
    case "write": { const r = markWrite(task, a as WriteAnswer); return { complete: r.ready, ok: r.ok }; }
    case "classify": return markClassify(task, a as ClassifyAnswer);
  }
}

/* ---- the one-pager ---- */

export interface OnePager {
  title: string;
  subtitle: string;
  /** The risk table (Module 1); empty when the extension has none. */
  rows: { code: string; risk: string; level: Level; score: number; action: string }[];
  /** Tables from classify tasks: the item, then the learner's own choice for each field. */
  tables: SheetTable[];
  /** Short sections of lines, above (`top`) or below the tables. */
  sections: SheetSection[];
  /** The learner's opening, at the top of the page under `openingHead`. */
  openingHead: string;
  opening: string;
  /** Points for the practice manager: these go on the page. */
  notes: string[];
  /** Notes to the learner about their own opening: shown beside the page,
   *  never on it or in its PDF (the page is for the practice manager). */
  feedback: string[];
}

export interface SheetTable { heading: string; columns: string[]; rows: string[][] }
export interface SheetSection { heading: string; top: boolean; lines: string[] }

/** One section line of the one-pager, as text: nothing while its task is unanswered. */
function sectionLine(ext: ExtensionManifest, answers: Record<string, unknown>, line: SectionLine): string[] {
  if (typeof line === "string") return [line];
  if ("field" in line) {
    const t = taskById(ext, line.from, "classify");
    const f = t?.fields.find((x) => x.id === line.field);
    if (!t || !f) return [];
    const ans = (answers[t.id] as ClassifyAnswer | undefined) ?? {};
    const picks = t.items.map((it) => ({ name: it.sheet ?? it.label, pick: ans[it.id]?.[f.id] ?? null }));
    const word = (id: string) => { const o = f.options.find((x) => x.id === id); return o?.short ?? o?.label ?? ""; };
    const keep = line.keep ?? f.options.map((o) => o.id);
    if (line.group) {
      return keep.flatMap((id) => {
        const names = picks.filter((p) => p.pick === id).map((p) => p.name);
        return names.length ? [endSentence(`${line.lead ?? word(id)}: ${names.map(lowerFirst).join("; ")}`)] : [];
      });
    }
    return picks.flatMap((p) => (p.pick && keep.includes(p.pick) ? [endSentence(`${p.name}: ${lowerFirst(word(p.pick))}`)] : []));
  }
  const t = taskById(ext, line.from, "chain");
  const ans = t ? (answers[t.id] as ChainAnswer | undefined) : undefined;
  if (!t || !ans) return [];
  if ("pick" in line) return ans.pick && line.pick[ans.pick] ? [line.pick[ans.pick]] : [];
  return [endSentence(`${line.lead}: ${ans.order.map((id, i) => `${i + 1}. ${line.steps[id] ?? ""}`).join("; ")}`)];
}

/** "Second factor" inside a line reads "second factor"; "PCs", "HTTPS" and file names stay as they are. */
function lowerFirst(s: string): string {
  return /^(A|[A-Z][a-z]+'?)( |$)/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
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
  const reg = d.register ? taskById(ext, d.register, "register") : null;
  const treat = d.treat ? taskById(ext, d.treat, "treat") : null;
  const write = taskById(ext, d.opening, "write");
  const regAns = (reg ? (answers[reg.id] as RegisterAnswer | undefined) : undefined) ?? (reg ? (emptyAnswer(reg) as RegisterAnswer) : { picks: {}, place: {} });
  const treatAns = (treat ? (answers[treat.id] as TreatAnswer | undefined) : undefined) ?? {};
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

  /* Each classify table carries only what the learner chose: a choice left blank stays blank. */
  const tables: SheetTable[] = (d.tables ?? []).flatMap((spec) => {
    const t = taskById(ext, spec.from, "classify");
    if (!t) return [];
    const ans = (answers[t.id] as ClassifyAnswer | undefined) ?? {};
    return [{
      heading: spec.heading,
      columns: [t.itemHead, ...t.fields.map((f) => f.label)],
      rows: [...(spec.given ?? []), ...t.items.map((it) => [it.sheet ?? it.label, ...t.fields.map((f) => {
        const o = f.options.find((x) => x.id === ans[it.id]?.[f.id]);
        return o ? o.short ?? o.label : "";
      })])],
    }];
  });

  const sections: SheetSection[] = (d.sections ?? [])
    .map((s) => ({ heading: s.heading, top: !!s.top, lines: s.lines.flatMap((l) => sectionLine(ext, answers, l)) }))
    .filter((s) => s.lines.length > 0);

  const feedback: string[] = [];
  if (write && d.topCheck && d.topNote) {
    const met = markWrite(write, writeAns).checks[d.topCheck];
    feedback.push(met ? d.topNote.met : d.topNote.missed);
  }
  return { title: d.title, subtitle: d.subtitle, rows, tables, sections, openingHead: openingHead(ext), opening: writeAns.text.trim(), notes: [...d.notes], feedback };
}
