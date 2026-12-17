import type { InstructLine, InstructPractise } from "@/app/ai-cleared/engine/types";
import { choiceVerdict, type Tone, type Verdict } from "../fluent-taskrun/logic";

/* The instruct practice (InstructPractice.tsx), as pure functions: choosing
 * the lines to save, testing them on a new case, choosing what to do about
 * the line it missed, tracing a wrong reply months later to the saved line
 * behind it, and fixing it. Nothing here calls an AI. */

export type Phase = "pick" | "test" | "testFix" | "later" | "laterFix" | "done";

export interface InstructState {
  phase: Phase;
  /* Candidate lines the learner chose to save. */
  picked: string[];
  saved: boolean;
  /* For each test check (by line id): did the learner say it was followed. */
  answers: Record<string, boolean>;
  tested: boolean;
  testFix: number | null;
  /* Months later: the reply sentence and the saved line they marked. */
  markedReply: string | null;
  markedLine: string | null;
  traced: boolean;
  laterFix: number | null;
}

export const START: InstructState = {
  phase: "pick",
  picked: [],
  saved: false,
  answers: {},
  tested: false,
  testFix: null,
  markedReply: null,
  markedLine: null,
  traced: false,
  laterFix: null,
};

export type Action =
  | { t: "toggle"; id: string }
  | { t: "save" }
  | { t: "toTest" }
  | { t: "answer"; line: string; followed: boolean }
  | { t: "checkTest" }
  | { t: "toTestFix" }
  | { t: "testFix"; pick: number }
  | { t: "toLater" }
  | { t: "markReply"; id: string }
  | { t: "markLine"; id: string }
  | { t: "checkLater" }
  | { t: "toLaterFix" }
  | { t: "laterFix"; pick: number }
  | { t: "finish" };

export const rightOf = (xs: { right?: boolean }[]) => xs.findIndex((x) => x.right);
export const keepers = (p: InstructPractise): InstructLine[] => p.candidates.filter((c) => c.keep);
/* After saving, the page holds the old line and the lines worth keeping. */
export const savedLines = (p: InstructPractise, fixed = false): { id: string; text: string }[] => [
  { id: p.saved.id, text: fixed ? p.later.fixed : p.saved.text },
  ...keepers(p).map((c) => ({ id: c.id, text: c.text })),
];
export const allAnswered = (p: InstructPractise, s: InstructState) => p.test.checks.every((c) => c.line in s.answers);
export const wrongSentence = (p: InstructPractise) => p.later.reply.find((r) => r.wrong)!;

export function reduce(p: InstructPractise, s: InstructState, a: Action): InstructState {
  switch (a.t) {
    case "toggle":
      if (s.phase !== "pick" || s.saved || !p.candidates.some((c) => c.id === a.id)) return s;
      return { ...s, picked: s.picked.includes(a.id) ? s.picked.filter((x) => x !== a.id) : [...s.picked, a.id] };
    case "save":
      return s.phase === "pick" && !s.saved && s.picked.length ? { ...s, saved: true } : s;
    case "toTest":
      return s.phase === "pick" && s.saved ? { ...s, phase: "test" } : s;
    case "answer":
      if (s.phase !== "test" || s.tested || !p.test.checks.some((c) => c.line === a.line)) return s;
      return { ...s, answers: { ...s.answers, [a.line]: a.followed } };
    case "checkTest":
      return s.phase === "test" && !s.tested && allAnswered(p, s) ? { ...s, tested: true } : s;
    case "toTestFix":
      return s.phase === "test" && s.tested ? { ...s, phase: "testFix" } : s;
    case "testFix":
      return s.phase === "testFix" && s.testFix === null ? { ...s, testFix: a.pick } : s;
    case "toLater":
      return s.phase === "testFix" && s.testFix !== null ? { ...s, phase: "later" } : s;
    case "markReply":
      return s.phase === "later" && !s.traced ? { ...s, markedReply: s.markedReply === a.id ? null : a.id } : s;
    case "markLine":
      return s.phase === "later" && !s.traced ? { ...s, markedLine: s.markedLine === a.id ? null : a.id } : s;
    case "checkLater":
      return s.phase === "later" && !s.traced && s.markedReply && s.markedLine ? { ...s, traced: true } : s;
    case "toLaterFix":
      return s.phase === "later" && s.traced ? { ...s, phase: "laterFix" } : s;
    case "laterFix":
      return s.phase === "laterFix" && s.laterFix === null ? { ...s, laterFix: a.pick } : s;
    case "finish":
      return s.phase === "laterFix" && s.laterFix !== null ? { ...s, phase: "done" } : s;
  }
}

/* ---------- feedback ---------- */

export type Check = { id: string; label: string; tone: Tone; title: string; body: string };

export function saveVerdict(p: InstructPractise, s: InstructState): Verdict {
  const keep = keepers(p);
  const wrong = p.candidates.filter((c) => !c.keep && s.picked.includes(c.id));
  const missed = keep.filter((c) => !s.picked.includes(c.id));
  const kept = keep.length - missed.length;
  const parts = [
    ...wrong.map((c) => `"${c.text}" ${c.why}`),
    ...(missed.length ? [`Worth saving too: ${missed.map((c) => `"${c.text.replace(/\.$/, "")}"`).join(" and ")}.`] : []),
    "We have saved the lines that belong, and left the rest out.",
  ];
  if (!wrong.length && !missed.length) return { tone: "ok", title: `All ${keep.length} rules, and nothing that does not belong.`, body: `Each one is a way of working you corrected more than once. ${parts[parts.length - 1]}` };
  return {
    tone: wrong.length ? "crit" : "warn",
    title: `${kept} of ${keep.length} rules${wrong.length ? `, and ${wrong.length === 1 ? "one line" : `${wrong.length} lines`} that should stay out` : ""}.`,
    body: parts.join(" "),
  };
}

export function testVerdict(p: InstructPractise, s: InstructState): Verdict {
  const right = p.test.checks.filter((c) => s.answers[c.line] === c.followed).length;
  const missed = p.test.checks.find((c) => !c.followed)!;
  const spot = s.answers[missed.line] === false;
  const body = p.test.checks.map((c) => c.why).join(" ");
  if (right === p.test.checks.length) return { tone: "ok", title: "All four checked right: it missed one line.", body };
  return { tone: spot ? "warn" : "crit", title: spot ? `You found the missed line, and ${right} of ${p.test.checks.length} right.` : "It missed a line, and the check did not catch it.", body };
}

export function traceVerdict(p: InstructPractise, s: InstructState): Verdict {
  const reply = s.markedReply === wrongSentence(p).id;
  const line = s.markedLine === p.saved.id;
  const body = `${p.later.news} The reply took the old figure from the line "${p.saved.text}" and said it as if it were true today.`;
  if (reply && line) return { tone: "ok", title: "Found it, and where it came from.", body };
  if (reply) return { tone: "warn", title: "The right sentence, but not where it came from.", body };
  if (line) return { tone: "warn", title: "The right saved line, but look again at the reply.", body };
  return { tone: "crit", title: "Not this time.", body };
}

export function checksOf(p: InstructPractise, s: InstructState): Check[] {
  const out: Check[] = [];
  if (s.saved) out.push({ id: "save", label: "What you saved", ...saveVerdict(p, s) });
  if (s.tested) out.push({ id: "test", label: "Testing it", ...testVerdict(p, s) });
  if (s.testFix !== null) out.push({ id: "testFix", label: "The line it missed", ...choiceVerdict(p.test.fix, s.testFix) });
  if (s.traced) out.push({ id: "trace", label: "The old line", ...traceVerdict(p, s) });
  if (s.laterFix !== null) out.push({ id: "laterFix", label: "Fixing it", ...choiceVerdict(p.later.fix, s.laterFix) });
  return out;
}
