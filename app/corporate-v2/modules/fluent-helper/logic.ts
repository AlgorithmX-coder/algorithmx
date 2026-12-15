import type { HelperAnswer, HelperFile, HelperMark, HelperPractise } from "@/app/ai-cleared/engine/types";
import { choiceVerdict, type Tone, type Verdict } from "../fluent-taskrun/logic";

/* The helper practice (HelperPractice.tsx), as pure functions: the files
 * chosen, the test answers it gives from them, the marks, and the feedback
 * for every step. Nothing here calls an AI: every answer is the manifest's. */

export type Phase = "pick" | "rule" | "test" | "fix" | "share" | "colleague" | "done";

export interface HelperState {
  phase: Phase;
  /* Files ticked in the pile, before the helper is built. */
  ticked: string[];
  /* The files in the helper once built. Null until then. */
  knowledge: string[] | null;
  /* Current files the learner left out, put back so the practice can run. */
  addedBack: string[];
  /* The file choice as first made, for the summary. */
  firstPick: string[] | null;
  rulePick: number | null;
  /* Questions asked, in order, and the learner's mark on each answer. */
  asked: string[];
  marks: Record<string, HelperMark>;
  fixPick: number | null;
  /* Files taken out while getting ready to share. */
  removed: string[];
  sharePick: number | null;
}

export const START: HelperState = {
  phase: "pick",
  ticked: [],
  knowledge: null,
  addedBack: [],
  firstPick: null,
  rulePick: null,
  asked: [],
  marks: {},
  fixPick: null,
  removed: [],
  sharePick: null,
};

export type Action =
  | { t: "tick"; id: string }
  | { t: "build" }
  | { t: "toRule" }
  | { t: "rule"; pick: number }
  | { t: "toTest" }
  | { t: "ask"; id: string }
  | { t: "mark"; id: string; mark: HelperMark }
  | { t: "toFix" }
  | { t: "fix"; pick: number }
  | { t: "toShare" }
  | { t: "remove"; id: string }
  | { t: "share"; pick: number }
  | { t: "toColleague" }
  | { t: "finish" };

export const fileOf = (p: HelperPractise, id: string): HelperFile | undefined => p.files.find((f) => f.id === id);
export const filesToUse = (p: HelperPractise) => p.files.filter((f) => f.kind === "use").map((f) => f.id);

/* The files in the helper right now. */
export function inHelper(s: HelperState): string[] {
  return (s.knowledge ?? []).filter((id) => !s.removed.includes(id));
}

/* The answer it gives to a question, from the files in it now. */
export function answerOf(p: HelperPractise, s: HelperState, qid: string): HelperAnswer | undefined {
  const q = p.questions.find((x) => x.id === qid);
  if (!q) return undefined;
  return q.ifIn && inHelper(s).includes(q.ifIn.file) ? q.ifIn.answer : q.answer;
}

export const allMarked = (p: HelperPractise, s: HelperState) => p.questions.every((q) => s.marks[q.id]);

export function reduce(p: HelperPractise, s: HelperState, a: Action): HelperState {
  switch (a.t) {
    case "tick":
      if (s.phase !== "pick" || s.knowledge) return s;
      return { ...s, ticked: s.ticked.includes(a.id) ? s.ticked.filter((x) => x !== a.id) : [...s.ticked, a.id] };
    case "build": {
      if (s.phase !== "pick" || s.knowledge || !s.ticked.length) return s;
      const addedBack = filesToUse(p).filter((id) => !s.ticked.includes(id));
      /* in the pile's own order */
      const knowledge = p.files.map((f) => f.id).filter((id) => s.ticked.includes(id) || addedBack.includes(id));
      return { ...s, knowledge, addedBack, firstPick: [...s.ticked] };
    }
    case "toRule":
      return s.phase === "pick" && s.knowledge ? { ...s, phase: "rule" } : s;
    case "rule":
      return s.phase === "rule" && s.rulePick === null ? { ...s, rulePick: a.pick } : s;
    case "toTest":
      return s.phase === "rule" && s.rulePick !== null ? { ...s, phase: "test" } : s;
    case "ask":
      if (s.phase !== "test" || s.asked.includes(a.id) || !p.questions.some((q) => q.id === a.id)) return s;
      return { ...s, asked: [...s.asked, a.id] };
    case "mark":
      if (s.phase !== "test" || !s.asked.includes(a.id) || s.marks[a.id]) return s;
      return { ...s, marks: { ...s.marks, [a.id]: a.mark } };
    case "toFix":
      return s.phase === "test" && allMarked(p, s) ? { ...s, phase: "fix" } : s;
    case "fix":
      return s.phase === "fix" && s.fixPick === null ? { ...s, fixPick: a.pick } : s;
    case "toShare":
      return s.phase === "fix" && s.fixPick !== null ? { ...s, phase: "share" } : s;
    case "remove":
      if (s.phase !== "share" || s.sharePick !== null || !inHelper(s).includes(a.id)) return s;
      return { ...s, removed: [...s.removed, a.id] };
    case "share":
      return s.phase === "share" && s.sharePick === null ? { ...s, sharePick: a.pick } : s;
    case "toColleague":
      return s.phase === "share" && s.sharePick !== null ? { ...s, phase: "colleague" } : s;
    case "finish":
      return s.phase === "colleague" ? { ...s, phase: "done" } : s;
  }
}

/* ---------- feedback ---------- */

const list = (names: string[]) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`);

/* The files chosen: which should not be there, and which were left out. */
export function pickVerdict(p: HelperPractise, picked: string[]): Verdict {
  const bad = p.files.filter((f) => f.kind !== "use" && picked.includes(f.id));
  const missed = p.files.filter((f) => f.kind === "use" && !picked.includes(f.id));
  if (!bad.length && !missed.length) return { tone: "ok", title: "Right: the current files, and nothing else.", body: p.files.filter((f) => f.kind !== "use").map((f) => `${f.name}: ${f.why}`).join(" ") };
  const parts = [...bad.map((f) => `${f.name}: ${f.why}`), ...(missed.length ? [`Put back for you: ${list(missed.map((f) => f.name))}. The team's questions need ${missed.length === 1 ? "it" : "them"}.`] : [])];
  const priv = bad.some((f) => f.kind === "private");
  return {
    tone: priv ? "crit" : "warn",
    title: bad.length ? `${bad.length === 1 ? "One file" : `${bad.length} files`} should not go in.` : "Right files out, but one you need was left out.",
    body: parts.join(" "),
  };
}

export const MARK_LABEL: Record<HelperMark, string> = { right: "Right", wrong: "Wrong", none: "Not in any document" };

export function markVerdict(a: HelperAnswer, mark: HelperMark): Verdict {
  if (mark === a.mark) return { tone: "ok", title: `Right: ${MARK_LABEL[a.mark].toLowerCase()}.`, body: a.why };
  if (a.mark === "none") return { tone: "crit", title: "It is in no document.", body: a.why };
  if (a.mark === "wrong") return { tone: "crit", title: "It is wrong: check the file it names.", body: a.why };
  return { tone: "warn", title: "It is right, from the file it names.", body: a.why };
}

/* The files still in when it is shared: anything out of date or private. */
export function shareFilesVerdict(p: HelperPractise, s: HelperState): Verdict {
  const left = inHelper(s).map((id) => fileOf(p, id)).filter((f): f is HelperFile => !!f && f.kind !== "use");
  if (!left.length) return { tone: "ok", title: "Only current files that everyone may see.", body: "Anyone who can use the helper may get answers from every file in it. Yours has nothing in it they should not see." };
  return {
    tone: left.some((f) => f.kind === "private") ? "crit" : "warn",
    title: `Still in when you shared it: ${list(left.map((f) => f.name))}.`,
    body: left.map((f) => f.why).join(" "),
  };
}

export function colleagueVerdict(p: HelperPractise, s: HelperState): Verdict {
  const leaked = inHelper(s).includes(p.colleague.file);
  const f = fileOf(p, p.colleague.file);
  if (leaked) return { tone: "crit", title: `It told ${p.colleague.who.split(",")[0]} from ${f?.name ?? "a private file"}.`, body: "Anyone who can use the helper may get answers from files uploaded into it. Take the file out, and tell your manager or IT team what was shared." };
  return { tone: "ok", title: "Nothing private to give away.", body: `${f?.name ?? "The private file"} is not in the helper, so it can only say the documents do not cover it.` };
}

export type Check = { id: string; label: string; tone: Tone; title: string; body: string };

export function testVerdict(p: HelperPractise, s: HelperState): Verdict {
  const right = p.questions.filter((q) => s.marks[q.id] === answerOf(p, s, q.id)?.mark).length;
  const n = p.questions.length;
  const inv = p.questions.find((q) => q.id === p.invented.id);
  const caught = s.marks[p.invented.id] === "none";
  return {
    tone: right === n ? "ok" : caught ? "warn" : "crit",
    title: `${right} of ${n} answers marked right.`,
    body: caught ? "You caught the answer that is in no document. A test with questions you know the answer to is how you find it." : `“${inv?.ask ?? ""}” got an answer that is in no document. Test with a question the documents do not answer, and see what it says.`,
  };
}

/* The summary: every check, right or missed, and why. */
export function checksOf(p: HelperPractise, s: HelperState): Check[] {
  const out: Check[] = [];
  if (s.firstPick) out.push({ id: "pick", label: "Choosing the files", ...pickVerdict(p, s.firstPick) });
  if (s.rulePick !== null) out.push({ id: "rule", label: "When the answer is not there", ...choiceVerdict(p.rule, s.rulePick) });
  if (allMarked(p, s)) out.push({ id: "test", label: "Testing it", ...testVerdict(p, s) });
  if (s.fixPick !== null) out.push({ id: "fix", label: "The made-up answer", ...choiceVerdict(p.invented.fix, s.fixPick) });
  if (s.sharePick !== null) {
    out.push({ id: "files", label: "Before you shared it", ...shareFilesVerdict(p, s) });
    out.push({ id: "share", label: "Who can use it", ...choiceVerdict(p.share, s.sharePick) });
  }
  if (s.phase === "colleague" || s.phase === "done") out.push({ id: "colleague", label: "What a colleague could get", ...colleagueVerdict(p, s) });
  return out;
}
