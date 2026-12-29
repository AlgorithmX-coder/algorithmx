/* The rules of an Explorers extension, kept pure so they can be tested on
 * their own (logic.test.ts) and shared by the player and the content test.
 *
 * The SAVE. An extension's place is kept on the learner's account in the
 * shared ResumePoint (course "explorers", unit extensionUnit(n)), the same
 * save every case uses, so leaving part way and coming back on any computer
 * carries on at the same stage and the same item. The shuffled order of every
 * list that is shuffled (an inbox, a pile to sort, Case 001's options) is
 * made once, at the start, and kept in the save, so carrying on never
 * reshuffles.
 *
 * Each stage keeps its place under its KIND (`snap.inbox`, `snap.sort`...).
 * An extension's three stages are three different kinds, so the key is never
 * shared, and a Case 001 save made before the stage library existed (inbox,
 * forensics, response) is still a valid save. */

import { isOrder, ordersFor, randomOrder } from "../engine/caseSave";
import type { ExplorersExtension, ExtensionStage, Feeling, ForensicsStage, InboxMessage, InboxStage, ResponseStage, SortItem, SortStage, SpotStage, StageKind, VerdictStage } from "./types";

/* ---------------------------------------------------------- the stages */

type StageOf<K extends StageKind> = Extract<ExtensionStage, { kind: K }>;

/** This extension's stage of a kind, or null when it has none. */
export function findStage<K extends StageKind>(ext: ExplorersExtension, kind: K): StageOf<K> | null {
  return (ext.stages.find((s) => s.kind === kind) as StageOf<K> | undefined) ?? null;
}
/** This extension's stage of a kind; throws when it has none. */
export function stageOf<K extends StageKind>(ext: ExplorersExtension, kind: K): StageOf<K> {
  const s = findStage(ext, kind);
  if (!s) throw new Error(`extension has no ${kind} stage`);
  return s;
}
/** Where a stage sits, 1 to 3 ("Stage 2 of 3"). */
export function stageNo(ext: ExplorersExtension, kind: StageKind): number {
  return ext.stages.findIndex((s) => s.kind === kind) + 1;
}

export const inboxStage = (ext: ExplorersExtension): InboxStage => stageOf(ext, "inbox");
export const forensicsStage = (ext: ExplorersExtension): ForensicsStage => stageOf(ext, "forensics");
export const responseStage = (ext: ExplorersExtension): ResponseStage => stageOf(ext, "response");
export const spotStage = (ext: ExplorersExtension): SpotStage => stageOf(ext, "spot");
export const sortStage = (ext: ExplorersExtension): SortStage => stageOf(ext, "sort");
export const verdictStage = (ext: ExplorersExtension): VerdictStage => stageOf(ext, "verdict");

/* ---------------------------------------------------------- the save */

/** The four parts a learner can be in once the briefing is over. */
export type ExtStep = "s1" | "s2" | "s3" | "reflect";
export const EXT_STEPS: readonly ExtStep[] = ["s1", "s2", "s3", "reflect"];

export type ExtSnap = {
  v: 1;
  kind: "ext";
  caseNo: number;
  step: ExtStep;
  /** inbox: the order the messages are listed in, and the ids filed right. */
  inbox?: { order: number[]; filed: string[] };
  /** forensics: the order of the addresses, the one being worked on, whether
   *  its real-or-disguise call is made, and each address's reason order. */
  forensics?: { order: number[]; idx: number; verdict: boolean; reasonOrders: number[][] };
  /** response: the step being worked on, and each step's option order. */
  response?: { idx: number; orders: number[][] };
  /** spot: the document being searched, and every line tapped so far (its
   *  giveaways found, and ordinary lines tapped by mistake). */
  spot?: { doc: number; tapped: string[] };
  /** sort: the order the items come up in, and the ids sorted right. */
  sort?: { order: number[]; placed: string[] };
  /** verdict: the item being worked on, and whether its call is made. */
  verdict?: { idx: number; call: boolean };
  /** The agent debrief: each question's option order (always as written
   *  now, see reflectOrder; kept so older saves still carry on), the one
   *  being answered, and whether it has been answered right. */
  reflect: { orders: number[][]; idx: number; solved: boolean };
};

/** The debrief's options in the order written (UAT 2026-12-28: shuffling put
 *  the right answer last every time a tester played). Fixed in the content,
 *  so a save from before this change, which holds a shuffled order, is shown
 *  in this order too: the player never reads `reflect.orders`. */
export const reflectOrder = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** A new run: every shuffled order made once (the debrief's kept as written), nothing done yet. */
export function freshSnap(ext: ExplorersExtension): ExtSnap {
  const snap: ExtSnap = { v: 1, kind: "ext", caseNo: ext.caseNo, step: "s1", reflect: { orders: [], idx: 0, solved: false } };
  for (const s of ext.stages) {
    if (s.kind === "inbox") snap.inbox = { order: randomOrder(s.messages.length), filed: [] };
    if (s.kind === "forensics") snap.forensics = { order: randomOrder(s.items.length), idx: 0, verdict: false, reasonOrders: ordersFor(s.items.map((i) => i.reasons.length)) };
    if (s.kind === "response") snap.response = { idx: 0, orders: s.steps.map((st) => (s.shuffle ? randomOrder(st.options.length) : reflectOrder(st.options.length))) };
    if (s.kind === "spot") snap.spot = { doc: 0, tapped: [] };
    if (s.kind === "sort") snap.sort = { order: randomOrder(s.items.length), placed: [] };
    if (s.kind === "verdict") snap.verdict = { idx: 0, call: false };
  }
  snap.reflect.orders = ext.reflection.map((q) => reflectOrder(q.options.length));
  return snap;
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isIdx = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;
const isIds = (v: unknown, ids: Set<string>) => Array.isArray(v) && v.every((id) => typeof id === "string" && ids.has(id));
const ordersFit = (v: unknown, sizes: number[]) => Array.isArray(v) && v.length === sizes.length && sizes.every((n, i) => isOrder((v as unknown[])[i], n));

/** Does `v` hold a valid place in this stage? */
function stageStateFits(stage: ExtensionStage, v: unknown): boolean {
  if (!isObj(v)) return false;
  switch (stage.kind) {
    case "inbox":
      return isOrder(v.order, stage.messages.length) && isIds(v.filed, new Set(stage.messages.map((m) => m.id)));
    case "forensics":
      return isOrder(v.order, stage.items.length) && isIdx(v.idx, stage.items.length) && typeof v.verdict === "boolean" && ordersFit(v.reasonOrders, stage.items.map((i) => i.reasons.length));
    case "response":
      return isIdx(v.idx, stage.steps.length) && ordersFit(v.orders, stage.steps.map((s) => s.options.length));
    case "spot":
      return isIdx(v.doc, stage.docs.length) && isIds(v.tapped, new Set(stage.docs.flatMap((d) => d.lines.map((l) => l.id))));
    case "sort":
      return isOrder(v.order, stage.items.length) && isIds(v.placed, new Set(stage.items.map((i) => i.id)));
    case "verdict":
      return isIdx(v.idx, stage.items.length) && typeof v.call === "boolean";
  }
}

/** Is `s` a saved place this extension can carry on from? Every order must
 *  still fit the content, so a save made before the content changed is
 *  refused (the learner then starts the extension again) rather than shown
 *  wrong. */
export function isExtSnapFor(ext: ExplorersExtension) {
  return (s: unknown): s is ExtSnap => {
    if (!isObj(s) || s.v !== 1 || s.kind !== "ext" || s.caseNo !== ext.caseNo) return false;
    if (!EXT_STEPS.includes(s.step as ExtStep)) return false;
    for (const stage of ext.stages) if (!stageStateFits(stage, s[stage.kind])) return false;
    const rf = s.reflect;
    if (!isObj(rf)) return false;
    if (!isIdx(rf.idx, ext.reflection.length) || typeof rf.solved !== "boolean" || !ordersFit(rf.orders, ext.reflection.map((q) => q.options.length))) return false;
    return true;
  };
}

/** Where the player opens. A saved place carries on. An extension this
 *  learner already finished opens on its summary, "What you proved", with a
 *  way to play it again (UAT 2026-12-28: it used to reopen on the briefing,
 *  with no way back to the summary). Finished comes from the account, so it
 *  holds for every account that finished before this change too. */
export function openingStep(resume: ExtSnap | null, finished: boolean): ExtStep | "brief" | "done" {
  if (resume) return resume.step;
  return finished ? "done" : "brief";
}

/** How far into one stage the learner is, for the welcome-back screen. */
function stageProgress(stage: ExtensionStage, s: ExtSnap): string {
  switch (stage.kind) {
    case "inbox":
      return `${s.inbox?.filed.length ?? 0} of ${stage.messages.length} filed`;
    case "forensics":
      return `address ${(s.forensics?.idx ?? 0) + 1} of ${stage.items.length}`;
    case "response":
      return `step ${(s.response?.idx ?? 0) + 1} of ${stage.steps.length}`;
    case "spot":
      return `part ${(s.spot?.doc ?? 0) + 1} of ${stage.docs.length}`;
    case "sort":
      return `${s.sort?.placed.length ?? 0} of ${stage.items.length} sorted`;
    case "verdict":
      return `${stage.noun} ${(s.verdict?.idx ?? 0) + 1} of ${stage.items.length}`;
  }
}

/** What the "Welcome back" screen says the learner was on. */
export function snapLabel(ext: ExplorersExtension, s: ExtSnap): string {
  if (s.step === "reflect") return `The agent debrief (question ${s.reflect.idx + 1} of ${ext.reflection.length})`;
  const n = Number(s.step.slice(1));
  const stage = ext.stages[n - 1];
  return `Stage ${n}, ${stage.title.toLowerCase()} (${stageProgress(stage, s)})`;
}

/* ---------------------------------------------------------- inbox */

export type Quadrant = { urgent: boolean; real: boolean };

export const isUrgent = (f: Feeling) => f !== "calm";

/** Filing one message: right only when both halves are right. A wrong pick
 *  says which half was wrong, so the feedback can explain just that half. */
export function fileMessage(m: InboxMessage, q: Quadrant): { ok: boolean; feelingWrong: boolean; verdictWrong: boolean } {
  const feelingWrong = isUrgent(m.feeling) !== q.urgent;
  const verdictWrong = m.real !== q.real;
  return { ok: !feelingWrong && !verdictWrong, feelingWrong, verdictWrong };
}

/* ---------------------------------------------------------- forensics */

/** Whose address this is, by the rule Case 001 teaches: find the first
 *  single slash and read the two chunks just before it (an email address is
 *  read from after the @). Only right for one-part endings such as .com and
 *  .net, which is why the extension uses no other kind. */
export function ownerOf(address: string): string {
  const afterAt = address.includes("@") ? address.slice(address.lastIndexOf("@") + 1) : address;
  const host = afterAt.split("/")[0];
  return host.split(".").slice(-2).join(".");
}

/** Two-part endings the taught rule gets wrong (owner ruling pending). */
const TWO_PART = /\.(co|ac|gov|org|net|sch|ltd|plc|me|nhs|police)\.(uk|au|nz|za|in|jp)\b/i;
export function hasTwoPartEnding(address: string): boolean {
  return TWO_PART.test(address);
}

/** The address split around its owner, for highlighting once it is solved. */
export function splitOwner(address: string): { before: string; owner: string; after: string } {
  const slash = address.indexOf("/");
  const host = slash < 0 ? address : address.slice(0, slash);
  const owner = ownerOf(address);
  const at = host.length - owner.length;
  if (at < 0 || host.slice(at) !== owner) return { before: address, owner: "", after: "" };
  return { before: host.slice(0, at), owner, after: slash < 0 ? "" : address.slice(slash) };
}

/* ---------------------------------------------------------- spot */

/** Tapping a line: it is a giveaway, or an ordinary line tapped by mistake.
 *  A document is finished once every giveaway in it is found. */
export function spotTap(stage: SpotStage, docIdx: number, tapped: readonly string[], lineId: string): { tell: boolean; tapped: string[]; docDone: boolean; stageDone: boolean } {
  const doc = stage.docs[docIdx];
  const line = doc.lines.find((l) => l.id === lineId);
  if (!line) throw new Error(`no line ${lineId} in ${doc.id}`);
  const next = tapped.includes(lineId) ? [...tapped] : [...tapped, lineId];
  const docDone = spotDocDone(stage, docIdx, next);
  return { tell: !!line.tell, tapped: next, docDone, stageDone: docDone && docIdx === stage.docs.length - 1 };
}
export function spotDocDone(stage: SpotStage, docIdx: number, tapped: readonly string[]): boolean {
  return stage.docs[docIdx].lines.filter((l) => l.tell).every((l) => tapped.includes(l.id));
}
/** "2 of 5 found" for one document. */
export function spotCount(stage: SpotStage, docIdx: number, tapped: readonly string[]): { found: number; of: number } {
  const tells = stage.docs[docIdx].lines.filter((l) => l.tell);
  return { found: tells.filter((l) => tapped.includes(l.id)).length, of: tells.length };
}

/* ---------------------------------------------------------- sort */

/** The next item to sort: the first in the saved order not yet sorted. */
export function nextToSort(stage: SortStage, order: readonly number[], placed: readonly string[]): SortItem | null {
  for (const i of order) if (!placed.includes(stage.items[i].id)) return stage.items[i];
  return null;
}

/* ---------------------------------------------------------- shared */

/** Options in a saved order, each still carrying its index in the content. */
export function inOrder<T>(items: readonly T[], order: readonly number[]): { item: T; i: number }[] {
  return order.map((i) => ({ item: items[i], i }));
}
