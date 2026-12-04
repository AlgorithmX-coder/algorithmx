/* Cyber Pro save and resume: the shape of a module's saved place, and the
 * plain rules around it. Pure functions only (no React, no fetch), so they
 * can be unit tested; WeekPlayer wires them to the shared account save
 * (app/lib/useResumePoint.ts, course "pro", unit = the module id).
 *
 * What a learner opens from the course hub is a MODULE (/pro/moduleNN, a
 * WeekManifest with five topics). Inside it, the smallest place they can be
 * is a FRAME:
 *   - the module overview (the topic map), or
 *   - one topic on one phase: intro, Learn (on idea k), See, Try, Check
 *     (explain it back plus the quick checks) or the topic's done screen.
 * The save holds which frame they were on plus every topic's answers so far,
 * so "Carry on" puts them back on that frame with everything still there. */

import { lessonCheckpointKey, type LessonCheckpoint, type LessonPhase, type TryScore, type WeekManifest } from "./types";

export type TutorMsg = { role: "user" | "assistant"; content: string };

/** One topic's place and answers. Small and declarative. */
export interface TopicSave {
  phase: LessonPhase;
  /** Which Learn idea (0-based) they were reading. */
  learnIdx?: number;
  didTry?: boolean;
  tryScore?: TryScore | null;
  explainDraft?: string;
  quizAnswers?: (number | null)[];
  quizWrong?: number[][];
  /** The AI tutor conversation on the Check screen. */
  chat?: TutorMsg[];
}

export interface ProModuleSave {
  v: 1;
  /** The topic open (0-based index), or null for the module overview. */
  at: number | null;
  /** Per-topic place, keyed by topic id. A finished topic is { phase: "done" }. */
  topics: Record<string, TopicSave>;
}

export const emptyModuleSave = (): ProModuleSave => ({ v: 1, at: null, topics: {} });

/** The ResumePoint unit for a module: its manifest id ("module-04"; Module 3
 *  is "week-01" for historical reasons). The same id ProProgress uses. */
export const moduleUnit = (week: Pick<WeekManifest, "id">) => week.id;

/** The module id a topic belongs to, from its id: "m5t2" is "module-05",
 *  "w1t3" is Module 3 ("week-01"), "m18t1" is the Code Lab ("module-18"). */
export function topicModuleId(topicId: string): string | null {
  const w = /^w1t\d+$/.exec(topicId);
  if (w) return "week-01";
  const m = /^m(\d+)t\d+$/.exec(topicId);
  if (!m) return null;
  return `module-${m[1].padStart(2, "0")}`;
}

/** The ResumePoint unit for a module number on the hub. */
export function unitForModuleN(n: number): string {
  return n === 3 ? "week-01" : `module-${String(n).padStart(2, "0")}`;
}

/** The topic ids finished, inside this save. */
export function savedDoneIds(save: ProModuleSave | null): string[] {
  if (!save) return [];
  return Object.entries(save.topics).filter(([, t]) => t.phase === "done").map(([id]) => id);
}

/** True once the learner has really begun the module: a topic past its
 *  introduction, or a topic finished. Opening a topic's intro and leaving
 *  again does not count, so that module still opens straight away. */
export function isModuleStarted(save: ProModuleSave | null): boolean {
  if (!save) return false;
  return Object.values(save.topics).some((t) => t.phase !== "intro");
}

/** True when every topic of the module is finished. */
export function isModuleFinished(week: Pick<WeekManifest, "topics">, doneIds: Iterable<string>): boolean {
  const done = new Set(doneIds);
  return week.topics.length > 0 && week.topics.every((t) => done.has(t.id));
}

/** Plain words for the frame, shown as "Last time you were on <label>." */
export function resumeLabel(week: Pick<WeekManifest, "topics">, save: ProModuleSave, doneCount?: number): string {
  const n = week.topics.length;
  if (save.at === null || !week.topics[save.at]) {
    const d = doneCount ?? savedDoneIds(save).length;
    return `the module overview, with ${d} of ${n} topics done`;
  }
  const topic = week.topics[save.at];
  const t = save.topics[topic.id];
  const head = `Topic ${save.at + 1}, ${topic.title}`;
  switch (t?.phase ?? "intro") {
    case "learn": {
      const k = Math.min(Math.max(0, t?.learnIdx ?? 0), Math.max(0, topic.learn.length - 1));
      return `${head}: Learn, idea ${k + 1} of ${topic.learn.length}`;
    }
    case "see":
      return `${head}: See, the real cases`;
    case "try":
      return `${head}: Try, the hands-on lab`;
    case "check": {
      const total = topic.check.quiz.length;
      const answered = (t?.quizAnswers ?? []).filter((a) => a !== null).length;
      if (answered >= total) return `${head}: Check, all ${total} quick checks answered`;
      if (answered > 0) return `${head}: Check, quick check ${answered + 1} of ${total}`;
      return `${head}: Check, explain it back`;
    }
    case "done":
      return `${head}: the end of the topic`;
    default:
      return `${head}: the introduction`;
  }
}

/* ---- keeping the snapshot inside the account save's size limit ---- */

// Under MAX_STATE_CHARS (64k) in app/lib/resumePoint.ts, and small enough that
// the closing-tab keepalive save (60k body limit) can still carry it.
const SAFE_CHARS = 50_000;
const MAX_CHAT_MSGS = 12;
const MAX_CHAT_CHARS = 2_500;

/** The save as it is stored: tutor chats trimmed, and if it is still too
 *  large, chats dropped and drafts cut, so a save is never refused outright. */
export function fitSave(save: ProModuleSave): ProModuleSave {
  const trimChat = (c: TutorMsg[] | undefined) =>
    c && c.length ? c.slice(-MAX_CHAT_MSGS).map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHAT_CHARS) })) : undefined;
  const topics: Record<string, TopicSave> = {};
  for (const [id, t] of Object.entries(save.topics)) {
    topics[id] = t.phase === "done" ? { phase: "done" } : { ...t, chat: trimChat(t.chat) };
  }
  let out: ProModuleSave = { v: 1, at: save.at, topics };
  if (JSON.stringify(out).length <= SAFE_CHARS) return out;
  // Too big: drop the tutor chats first (the learner's own words stay).
  const stripped: Record<string, TopicSave> = {};
  for (const [id, t] of Object.entries(topics)) stripped[id] = { ...t, chat: undefined };
  out = { v: 1, at: save.at, topics: stripped };
  if (JSON.stringify(out).length <= SAFE_CHARS) return out;
  const cut: Record<string, TopicSave> = {};
  for (const [id, t] of Object.entries(stripped)) cut[id] = { ...t, explainDraft: t.explainDraft?.slice(0, 4_000) };
  return { v: 1, at: save.at, topics: cut };
}

/** Read a stored value back defensively: anything malformed becomes null. */
export function parseSave(raw: unknown): ProModuleSave | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Partial<ProModuleSave>;
  if (r.v !== 1 || !r.topics || typeof r.topics !== "object") return null;
  const at = typeof r.at === "number" && r.at >= 0 ? Math.floor(r.at) : null;
  return { v: 1, at, topics: r.topics as Record<string, TopicSave> };
}

/* ---- the old browser-only checkpoints (pro:lesson:<topicId>) ---- */

type Store = Pick<Storage, "getItem" | "removeItem" | "key" | "length">;

function readCheckpoint(store: Store, topicId: string): LessonCheckpoint | null {
  try {
    const raw = store.getItem(lessonCheckpointKey(topicId));
    if (!raw) return null;
    const cp = JSON.parse(raw) as LessonCheckpoint;
    return cp && cp.id === topicId && typeof cp.phase === "string" ? cp : null;
  } catch {
    return null;
  }
}

/** A module's place built from the old per-topic browser checkpoints, or
 *  null when they show no real start, or the module was already finished.
 *  The old save did not record which topic was open, so the frame is the
 *  first topic left part-way (or the overview when none is). */
export function legacyModuleSave(week: Pick<WeekManifest, "topics">, store: Store): ProModuleSave | null {
  const topics: Record<string, TopicSave> = {};
  let at: number | null = null;
  week.topics.forEach((t, i) => {
    const cp = readCheckpoint(store, t.id);
    if (!cp) return;
    if (cp.phase === "done") { topics[t.id] = { phase: "done" }; return; }
    if (cp.phase === "intro") return;
    topics[t.id] = {
      phase: cp.phase,
      didTry: !!cp.didTry,
      explainDraft: cp.explainDraft ?? "",
      quizAnswers: Array.isArray(cp.quizAnswers) ? cp.quizAnswers : undefined,
      quizWrong: Array.isArray(cp.quizWrong) ? cp.quizWrong : undefined,
    };
    if (at === null) at = i;
  });
  const save: ProModuleSave = { v: 1, at, topics };
  if (!isModuleStarted(save)) return null;
  if (isModuleFinished(week, savedDoneIds(save))) return null;
  return save;
}

/** The module's topics that the old browser save says are in progress (not
 *  finished). Finished ones are left for importLegacyDone, which only
 *  removes them once the server has them. */
export function legacyInProgressKeys(week: Pick<WeekManifest, "topics">, store: Store): string[] {
  return week.topics
    .filter((t) => { const cp = readCheckpoint(store, t.id); return !!cp && cp.phase !== "done"; })
    .map((t) => lessonCheckpointKey(t.id));
}

/** Every topic the old browser save marks finished, grouped by module id. */
export function legacyDoneByModule(store: Store): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  try {
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i);
      if (!k || !k.startsWith("pro:lesson:")) continue;
      const id = k.slice("pro:lesson:".length);
      const cp = readCheckpoint(store, id);
      const mod = topicModuleId(id);
      if (!cp || cp.phase !== "done" || !mod) continue;
      (out[mod] ??= []).push(id);
    }
  } catch { /* storage unavailable */ }
  return out;
}
