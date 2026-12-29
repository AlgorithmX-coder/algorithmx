/* The rules of an Explorers extension, kept pure so they can be tested on
 * their own (logic.test.ts) and shared by the player and the content test.
 *
 * The SAVE. An extension's place is kept on the learner's account in the
 * shared ResumePoint (course "explorers", unit extensionUnit(n)), the same
 * save every case uses, so leaving part way and coming back on any computer
 * carries on at the same stage and the same item. The shuffled order of every
 * list (the inbox, the addresses, every set of options) is made once, at the
 * start, and kept in the save, so carrying on never reshuffles. */

import { isOrder, ordersFor, randomOrder } from "../engine/caseSave";
import type { ExplorersExtension, Feeling, ForensicsStage, InboxMessage, InboxStage, ResponseStage } from "./types";

/* ---------------------------------------------------------- the save */

/** The four parts a learner can be in once the briefing is over. */
export type ExtStep = "s1" | "s2" | "s3" | "reflect";
export const EXT_STEPS: readonly ExtStep[] = ["s1", "s2", "s3", "reflect"];

export type ExtSnap = {
  v: 1;
  kind: "ext";
  caseNo: number;
  step: ExtStep;
  /** Stage 1: the order the messages are listed in, and the ids filed right. */
  inbox: { order: number[]; filed: string[] };
  /** Stage 2: the order of the addresses, the one being worked on, whether
   *  its real-or-disguise call is made, and each address's reason order. */
  forensics: { order: number[]; idx: number; verdict: boolean; reasonOrders: number[][] };
  /** Stage 3: the step being worked on, and each step's option order. */
  response: { idx: number; orders: number[][] };
  /** The agent debrief: each question's option order (always as written
   *  now, see reflectOrder; kept so older saves still carry on), the one
   *  being answered, and whether it has been answered right. */
  reflect: { orders: number[][]; idx: number; solved: boolean };
};

export function inboxStage(ext: ExplorersExtension): InboxStage {
  const s = ext.stages.find((x) => x.kind === "inbox");
  if (!s || s.kind !== "inbox") throw new Error("extension has no inbox stage");
  return s;
}
export function forensicsStage(ext: ExplorersExtension): ForensicsStage {
  const s = ext.stages.find((x) => x.kind === "forensics");
  if (!s || s.kind !== "forensics") throw new Error("extension has no forensics stage");
  return s;
}
export function responseStage(ext: ExplorersExtension): ResponseStage {
  const s = ext.stages.find((x) => x.kind === "response");
  if (!s || s.kind !== "response") throw new Error("extension has no response stage");
  return s;
}

/** The debrief's options in the order written (UAT 2026-12-28: shuffling put
 *  the right answer last every time a tester played). Fixed in the content,
 *  so a save from before this change, which holds a shuffled order, is shown
 *  in this order too: the player never reads `reflect.orders`. */
export const reflectOrder = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** A new run: every order shuffled once (the debrief's kept as written), nothing done yet. */
export function freshSnap(ext: ExplorersExtension): ExtSnap {
  const inbox = inboxStage(ext);
  const forensics = forensicsStage(ext);
  const response = responseStage(ext);
  return {
    v: 1,
    kind: "ext",
    caseNo: ext.caseNo,
    step: "s1",
    inbox: { order: randomOrder(inbox.messages.length), filed: [] },
    forensics: { order: randomOrder(forensics.items.length), idx: 0, verdict: false, reasonOrders: ordersFor(forensics.items.map((i) => i.reasons.length)) },
    response: { idx: 0, orders: ordersFor(response.steps.map((s) => s.options.length)) },
    reflect: { orders: ext.reflection.map((q) => reflectOrder(q.options.length)), idx: 0, solved: false },
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isIdx = (v: unknown, n: number): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < n;

/** Is `s` a saved place this extension can carry on from? Every order must
 *  still fit the content, so a save made before the content changed is
 *  refused (the learner then starts the extension again) rather than shown
 *  wrong. */
export function isExtSnapFor(ext: ExplorersExtension) {
  return (s: unknown): s is ExtSnap => {
    if (!isObj(s) || s.v !== 1 || s.kind !== "ext" || s.caseNo !== ext.caseNo) return false;
    if (!EXT_STEPS.includes(s.step as ExtStep)) return false;
    const inbox = inboxStage(ext), forensics = forensicsStage(ext), response = responseStage(ext);
    const ib = s.inbox, fx = s.forensics, rs = s.response, rf = s.reflect;
    if (!isObj(ib) || !isObj(fx) || !isObj(rs) || !isObj(rf)) return false;
    const ids = new Set(inbox.messages.map((m) => m.id));
    if (!isOrder(ib.order, inbox.messages.length) || !Array.isArray(ib.filed) || !ib.filed.every((id) => typeof id === "string" && ids.has(id))) return false;
    if (!isOrder(fx.order, forensics.items.length) || !isIdx(fx.idx, forensics.items.length) || typeof fx.verdict !== "boolean") return false;
    if (!Array.isArray(fx.reasonOrders) || fx.reasonOrders.length !== forensics.items.length || !forensics.items.every((it, i) => isOrder((fx.reasonOrders as unknown[])[i], it.reasons.length))) return false;
    if (!isIdx(rs.idx, response.steps.length) || !Array.isArray(rs.orders) || rs.orders.length !== response.steps.length || !response.steps.every((st, i) => isOrder((rs.orders as unknown[])[i], st.options.length))) return false;
    if (!isIdx(rf.idx, ext.reflection.length) || typeof rf.solved !== "boolean" || !Array.isArray(rf.orders) || rf.orders.length !== ext.reflection.length || !ext.reflection.every((q, i) => isOrder((rf.orders as unknown[])[i], q.options.length))) return false;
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

/** What the "Welcome back" screen says the learner was on. */
export function snapLabel(ext: ExplorersExtension, s: ExtSnap): string {
  const name = (k: "inbox" | "forensics" | "response") => ext.stages.find((x) => x.kind === k)?.title.toLowerCase() ?? k;
  if (s.step === "s1") return `Stage 1, ${name("inbox")} (${s.inbox.filed.length} of ${inboxStage(ext).messages.length} filed)`;
  if (s.step === "s2") return `Stage 2, ${name("forensics")} (address ${s.forensics.idx + 1} of ${forensicsStage(ext).items.length})`;
  if (s.step === "s3") return `Stage 3, ${name("response")} (step ${s.response.idx + 1} of ${responseStage(ext).steps.length})`;
  return `The agent debrief (question ${s.reflect.idx + 1} of ${ext.reflection.length})`;
}

/* ---------------------------------------------------------- stage 1 */

export type Quadrant = { urgent: boolean; real: boolean };

export const isUrgent = (f: Feeling) => f !== "calm";

/** Filing one message: right only when both halves are right. A wrong pick
 *  says which half was wrong, so the feedback can explain just that half. */
export function fileMessage(m: InboxMessage, q: Quadrant): { ok: boolean; feelingWrong: boolean; verdictWrong: boolean } {
  const feelingWrong = isUrgent(m.feeling) !== q.urgent;
  const verdictWrong = m.real !== q.real;
  return { ok: !feelingWrong && !verdictWrong, feelingWrong, verdictWrong };
}

/* ---------------------------------------------------------- stage 2 */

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

/* ---------------------------------------------------------- shared */

/** Options in a saved order, each still carrying its index in the content. */
export function inOrder<T>(items: readonly T[], order: readonly number[]): { item: T; i: number }[] {
  return order.map((i) => ({ item: items[i], i }));
}
