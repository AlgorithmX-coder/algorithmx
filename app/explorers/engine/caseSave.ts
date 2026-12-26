/**
 * Save and resume for every Cyber Explorers case, on the learner's account
 * (app/lib/useResumePoint.ts, course "explorers", unit = the case id).
 *
 * The page (CaseResumeGate) loads the save before anything plays and asks
 * "carry on or start again". The case's player then gets a CaseSave: the
 * snapshot to carry on from (or null for a fresh start), `save` to call on
 * every new frame, and `clear` for when the case is finished or restarted.
 *
 * Two snapshot shapes, one per kind of player:
 *
 *  - Cases 1-5 (MissionRuntime) move through screens: `MissionSnap` is the
 *    screen (`pos`), the XP events earned so far, the map moment if one was
 *    showing, and where inside the screen they were (LEARN line, question).
 *
 *  - Cases 6-20 (Phone, Console, War Room) play a script into a chat log:
 *    `ScriptSnap` is the stage (skill / boss / test), how many frames of that
 *    stage had finished, and every answer given in it. Carry on re-runs the
 *    stage's script with those answers, instantly and silently, until it
 *    reaches the saved frame, so the chat, answers and feedback already on
 *    screen come back exactly as they were. From that frame on it plays
 *    normally, voice and pacing included. `ScriptCursor` does the counting.
 */

import type { AwardEvent, BeatPos } from "./types";
import { checkpointStorageKey } from "./types";
import { accountTagHere } from "./accountProgress";

/* ------------------------------------------------------------ shared */

/** What a case's player gets from the page. */
export type CaseSave<S> = {
  /** Where to carry on from, or null to start the case from the beginning. */
  resume: S | null;
  /** Record the frame the learner is now on. */
  save: (state: S, label: string) => void;
  /** The case was finished (or restarted): forget the saved place. */
  clear: () => void;
};

/** For dev deep links (?case=N&at=boss): plays without touching a real save. */
export function noSave<S>(): CaseSave<S> {
  return { resume: null, save: () => {}, clear: () => {} };
}

/** Which part of a Phone / Console / War Room case a frame belongs to. */
export type CaseStage =
  | { kind: "skill"; index: number }
  | { kind: "boss" }
  | { kind: "test" };

export const sameStage = (a: CaseStage, b: CaseStage) =>
  a.kind === b.kind && (a.kind !== "skill" || (b.kind === "skill" && a.index === b.index));

/* ------------------------------------------------- cases 6-20: scripts */

/** Progress on the must-pass test itself (its own screen, not the script). */
export type TestSnap = {
  qi: number;
  correct: number;
  result: "pass" | "fail" | null;
  /** The order each question's options were shown in, so they come back in place. */
  orders?: number[][];
  /** Two-part questions (Cases 18-20): the order of the follow-up's options. */
  whyOrders?: number[][];
};

/* ------------------------------------------------- option orders */

/** A fresh random order for n options. */
export function randomOrder(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Is `o` an order of exactly n options (each index once)? */
export function isOrder(o: unknown, n: number): o is number[] {
  if (!Array.isArray(o) || o.length !== n) return false;
  const seen = new Set<number>();
  for (const v of o) {
    if (!Number.isInteger(v) || v < 0 || v >= n || seen.has(v)) return false;
    seen.add(v);
  }
  return true;
}

/** One order per question: the saved ones when they still fit the questions
 *  (carrying on), a fresh shuffle for any that do not (a new run). */
export function ordersFor(sizes: number[], saved?: unknown): number[][] {
  const old = Array.isArray(saved) ? saved : [];
  return sizes.map((n, i) => (isOrder(old[i], n) ? (old[i] as number[]).slice() : randomOrder(n)));
}

export type ScriptSnap = {
  v: 1;
  kind: "script";
  stage: CaseStage;
  /** Frames of this stage that had finished; carry on lands on frame `beat`. */
  beat: number;
  /** What each finished question or Continue in this stage resolved with. */
  answers: string[];
  /** The order of every shuffled set of options in this stage, in the order
   *  they were shown, so a carried-on question shows them where they were. */
  orders?: number[][];
  /** Set while the learner is on the test screen. */
  test?: TestSnap;
};

export function isScriptSnap(s: unknown): s is ScriptSnap {
  if (!s || typeof s !== "object") return false;
  const o = s as Partial<ScriptSnap>;
  return (
    o.v === 1 &&
    o.kind === "script" &&
    !!o.stage &&
    typeof o.stage === "object" &&
    (o.stage.kind === "boss" || o.stage.kind === "test" || (o.stage.kind === "skill" && Number.isInteger((o.stage as { index?: unknown }).index))) &&
    Number.isInteger(o.beat) &&
    Array.isArray(o.answers) &&
    o.answers.every((a) => typeof a === "string") &&
    (o.orders === undefined || (Array.isArray(o.orders) && o.orders.every((x) => Array.isArray(x))))
  );
}

/**
 * Counts the frames of a scripted case so it can be saved after every one
 * and rebuilt on carry on. A frame is anything the learner sees arrive and
 * waits on: a WREN line (`frame`) or a question or Continue (`ask`).
 *
 * While rebuilding (`replaying`), frames are skipped instantly with no voice,
 * and questions answer themselves with the recorded answers. The first frame
 * past the saved one plays normally, so a line that was cut off mid-sentence
 * starts again from its beginning.
 */
export class ScriptCursor {
  private stage: CaseStage | null = null;
  private beat = 0;
  private answers: string[] = [];
  private target = 0;
  private replayAnswers: string[] = [];
  private ai = 0;
  private orders: number[][] = [];
  private replayOrders: number[][] = [];
  private oi = 0;
  private pending: ScriptSnap | null;
  private label = "";
  private base = "";
  private q = 0;
  private stopped = false;

  constructor(resume: ScriptSnap | null, private readonly onSave: (snap: ScriptSnap, label: string) => void) {
    this.pending = resume && !resume.test ? resume : null;
  }

  /** A new stage starts. `label` names it; `base` prefixes its questions. */
  enter(stage: CaseStage, label: string, base = label) {
    this.stage = stage;
    this.beat = 0;
    this.answers = [];
    this.label = label;
    this.base = base;
    this.q = 0;
    const p = this.pending;
    if (p && sameStage(p.stage, stage)) {
      this.target = p.beat;
      this.replayAnswers = p.answers.slice();
      this.replayOrders = Array.isArray(p.orders) ? p.orders : [];
      this.pending = null;
    } else {
      this.target = 0;
      this.replayAnswers = [];
      this.replayOrders = [];
    }
    this.ai = 0;
    this.orders = [];
    this.oi = 0;
  }

  /**
   * The order to show n shuffled options in. Rebuilding a stage (and on the
   * frame it was saved on), the k-th shuffle of the stage returns the order
   * recorded last time; anything new is shuffled afresh. Every order is kept
   * in the save.
   */
  shuffle(n: number): number[] {
    const old = this.replayOrders[this.oi];
    this.oi += 1;
    const o = isOrder(old, n) ? old.slice() : randomOrder(n);
    this.orders.push(o);
    return o.slice();
  }

  /** True while earlier frames are being rebuilt (and after `stop`). */
  get replaying(): boolean {
    return this.stopped || this.beat < this.target;
  }

  /** The words for where the learner is now ("Skill 2, question 1"), for a problem report. */
  get place(): string {
    return this.label;
  }

  /** The words for frames from here on ("the end of Skill 2"). */
  at(label: string) {
    this.label = label;
  }

  /** A question starts: the label becomes "<base>, question N". */
  question() {
    this.q += 1;
    this.label = `${this.base}, question ${this.q}`;
  }

  /** A line or other frame starts. True: skip it silently (rebuilding). */
  frame(): boolean {
    if (this.stopped) return true;
    const i = this.beat++;
    if (i < this.target) return true;
    this.persist(i);
    return false;
  }

  /**
   * A question or Continue starts. While rebuilding it returns the recorded
   * answer; `valid` checks it still fits (content can change between
   * visits), and a misfit ends the rebuild so the question is asked for real.
   */
  ask(valid?: (answer: string) => boolean): { replay: true; answer: string } | { replay: false } {
    if (this.stopped) return { replay: false };
    const i = this.beat++;
    if (i < this.target) {
      const a = this.replayAnswers[this.ai];
      if (a !== undefined && (!valid || valid(a))) {
        this.ai += 1;
        this.answers.push(a);
        return { replay: true, answer: a };
      }
      this.target = i; // the record ran out or no longer fits: ask for real
    }
    this.persist(i);
    return { replay: false };
  }

  /** The learner answered the live question. */
  answered(answer: string) {
    if (this.stopped) return;
    this.answers.push(answer);
    this.persist(this.beat);
  }

  /** The learner is on the test screen. */
  saveTest(test: TestSnap, label: string) {
    if (this.stopped) return;
    this.onSave({ v: 1, kind: "script", stage: { kind: "test" }, beat: 0, answers: [], test }, label);
  }

  /** The player has gone (left, or the case finished): never save again. */
  stop() {
    this.stopped = true;
  }

  /** The player is on screen (again: React's dev double mount stops it once). */
  live() {
    this.stopped = false;
  }

  get isStopped() {
    return this.stopped;
  }

  private persist(beat: number) {
    if (this.stopped || !this.stage) return;
    this.onSave({ v: 1, kind: "script", stage: this.stage, beat, answers: this.answers.slice(), orders: this.orders.map((o) => o.slice()) }, this.label);
  }
}

/** Words for the test screen's own frames. */
export function testLabel(t: TestSnap, total: number): string {
  if (t.result) return "your final test score";
  return `the final test, question ${Math.min(t.qi + 1, total)}`;
}

/* The browser save these players kept before this one (stage only). Read
   once, when the account has no save, so a child part-way through a case on
   the day this ships keeps their place. */
const LEGACY_STAGE_KEY = (caseId: string) => `explorers:progress:${caseId}`;

export function legacyScriptSave(caseId: string, skills: { n: number; title: string }[]): { state: ScriptSnap; label: string } | null {
  try {
    const raw = localStorage.getItem(LEGACY_STAGE_KEY(caseId));
    if (!raw) return null;
    const s = JSON.parse(raw) as CaseStage;
    const ok = s && (s.kind === "boss" || s.kind === "test" || (s.kind === "skill" && Number.isInteger(s.index) && s.index > 0 && s.index < skills.length));
    if (!ok) return null;
    const label = s.kind === "boss" ? "the boss" : s.kind === "test" ? "the final test" : `Skill ${skills[s.index].n}: ${skills[s.index].title}`;
    return { state: { v: 1, kind: "script", stage: s, beat: 0, answers: [] }, label };
  } catch {
    return null;
  }
}

export function dropLegacyScriptSave(caseId: string) {
  try {
    localStorage.removeItem(LEGACY_STAGE_KEY(caseId));
  } catch {
    /* ignore */
  }
}

/* --------------------------------------------- cases 1-5: MissionRuntime */

/** Where inside the current screen the learner was. `at` is the screen. */
export type MissionSub = {
  at: string;
  learn?: { shown: number; ended: boolean; artifactDone?: boolean; revealed?: string[] };
  quiz?: { idx: number; solved: boolean; orders?: number[][] };
  boss?: "intro" | "fight" | "down";
  test?: { phase: "intro" | "test" | "passed" | "failed"; idx: number; answers: (string | null)[]; picked: string | null; orders?: number[][] };
};

export type MissionSnap = {
  v: 1;
  kind: "mission";
  pos: BeatPos;
  events: AwardEvent[];
  mapGate: number | null;
  sub?: MissionSub;
};

export const posKey = (p: BeatPos) =>
  p.beat === "cycle" ? `cycle:${p.cycleIndex}:${p.stage}` : p.beat === "incident" ? "incident" : p.beat;

export function isMissionSnap(s: unknown): s is MissionSnap {
  if (!s || typeof s !== "object") return false;
  const o = s as Partial<MissionSnap>;
  return o.v === 1 && o.kind === "mission" && !!o.pos && typeof o.pos === "object" && typeof o.pos.beat === "string" && Array.isArray(o.events);
}

/**
 * Cases 1-5 still write their browser checkpoint (the map reads it for the
 * case's status, XP and the unlock gate). Copies written by this version are
 * marked `acct`, so only a checkpoint from before the account save existed is
 * ever offered as a legacy save, and only once. They are also stamped `by`
 * with the account the map last loaded, so on a shared computer the map never
 * counts one for another account (accountProgress.ts).
 */
type LocalCheckpoint = { missionId: string; pos: BeatPos; events: AwardEvent[]; acct?: 1; by?: string };

export function writeMissionCheckpoint(missionId: string, pos: BeatPos, events: AwardEvent[]) {
  try {
    const by = accountTagHere();
    localStorage.setItem(checkpointStorageKey(missionId), JSON.stringify({ missionId, pos, events, acct: 1, ...(by ? { by } : {}) } satisfies LocalCheckpoint));
  } catch {
    /* ignore */
  }
}

export function legacyMissionSave(missionId: string): { state: MissionSnap; label: string } | null {
  try {
    const raw = localStorage.getItem(checkpointStorageKey(missionId));
    if (!raw) return null;
    const cp = JSON.parse(raw) as LocalCheckpoint;
    if (cp.acct || cp.missionId !== missionId || !cp.pos || typeof cp.pos.beat !== "string") return null;
    if (cp.pos.beat === "transmission" || cp.pos.beat === "briefing" || cp.pos.beat === "closed") return null;
    const state: MissionSnap = { v: 1, kind: "mission", pos: cp.pos, events: Array.isArray(cp.events) ? cp.events : [], mapGate: null };
    return { state, label: missionLabel(state, null) };
  } catch {
    return null;
  }
}

/** Keeps the checkpoint (the map needs it) but marks it as already moved. */
export function dropLegacyMissionSave(missionId: string) {
  try {
    const raw = localStorage.getItem(checkpointStorageKey(missionId));
    if (!raw) return;
    const cp = JSON.parse(raw) as LocalCheckpoint;
    if (cp.acct) return;
    localStorage.setItem(checkpointStorageKey(missionId), JSON.stringify({ ...cp, acct: 1 }));
  } catch {
    /* ignore */
  }
}

/** Plain words for a Case 1-5 frame, for "Last time you were on ...". */
export function missionLabel(s: Pick<MissionSnap, "pos" | "mapGate" | "sub">, cycles: { title: string }[] | null): string {
  const { pos, mapGate } = s;
  const sub = s.sub && s.sub.at === posKey(pos) ? s.sub : undefined;
  if (mapGate !== null && mapGate !== undefined) {
    const total = cycles?.length ?? 3;
    return mapGate >= total ? "the mission map, after the boss" : `the mission map, after Skill ${mapGate + 1}`;
  }
  if (pos.beat === "cycle") {
    const n = pos.cycleIndex + 1;
    const title = cycles?.[pos.cycleIndex]?.title;
    const named = title ? `Skill ${n}: ${title}` : `Skill ${n}`;
    if (pos.stage === "intel") return `${named}, learning`;
    if (pos.stage === "fieldwork") return `${named}, practice`;
    return `Skill ${n}, question ${(sub?.quiz?.idx ?? 0) + 1}`;
  }
  if (pos.beat === "incident") return sub?.boss === "down" ? "the boss, beaten" : "the boss";
  if (pos.beat === "catch") {
    const t = sub?.test;
    if (!t || t.phase === "intro") return "the test";
    if (t.phase === "test") return `the test, question ${t.idx + 1}`;
    return "your test score";
  }
  if (pos.beat === "debrief") return "the mission report";
  return "the start of the case";
}
