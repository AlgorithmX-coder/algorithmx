import type { Tool, TaskRunApproval, TaskRunBriefPart, TaskRunChoice, TaskRunDecision, TaskRunPractise } from "@/app/ai-cleared/engine/types";

/* The simulated task run (TaskRunPractice.tsx), as pure functions: the
 * scripted brief check, the run as a reducer, and the feedback for every
 * answer. Nothing here calls an AI: the run is the manifest's script. */

export type Tone = "ok" | "warn" | "crit";
export type Verdict = { tone: Tone; title: string; body: string };

/* ---------- the brief ---------- */

export const BRIEF_PARTS: TaskRunBriefPart[] = ["outcome", "sources", "limits", "stop"];

/* Generous on purpose: a learner who names each part in their own words
 * passes. A part is there when any of its patterns matches. */
const PART_RX: Record<TaskRunBriefPart, RegExp[]> = {
  outcome: [/\b(list|table|spreadsheet|sheet|document|tracker|schedule|report|summary|rota|letter)s?\b/i],
  sources: [
    /\b(notes?|emails?|walk-?round|attached|attachments?|folder|files?)\b/i,
    /\b(from|using|use) (the|my|these|those|only)\b/i,
  ],
  limits: [
    /\b(do not|don'?t|dont|never|must not|mustn'?t|nothing (else|outside|more))\b/i,
    /\bonly\b/i,
    /\bwithout (asking|checking|me)\b/i,
  ],
  stop: [
    /\b(ask me|check with me|stop and ask|stop|pause|wait for me|confirm with me|come back to me)\b/i,
    /\bif (you are |you'?re |you )?(unsure|not sure|in doubt|stuck|cannot|can'?t)\b/i,
    /\bif (anything|something|a snag|an item|it|one) (is |looks |seems )?(unclear|missing|odd|wrong|does not match)\b/i,
  ],
};

export function briefParts(text: string): Record<TaskRunBriefPart, boolean> {
  const t = text.replace(/[‘’]/g, "'");
  return {
    outcome: PART_RX.outcome.some((r) => r.test(t)),
    sources: PART_RX.sources.some((r) => r.test(t)),
    limits: PART_RX.limits.some((r) => r.test(t)),
    stop: PART_RX.stop.some((r) => r.test(t)),
  };
}

export function partsCount(parts: Record<TaskRunBriefPart, boolean>): number {
  return BRIEF_PARTS.filter((k) => parts[k]).length;
}

export function briefVerdict(p: TaskRunPractise, parts: Record<TaskRunBriefPart, boolean>): Verdict {
  const n = partsCount(parts);
  const missing = p.brief.parts.filter((x) => !parts[x.id]);
  if (n === 4) return { tone: "ok", title: "All four parts are in your brief.", body: "It knows what finished looks like, what to use, what not to do, and when to come back to you." };
  return {
    tone: n >= 2 ? "warn" : "crit",
    title: `${n} of 4 parts. Missing: ${missing.map((x) => x.label.toLowerCase()).join(", ")}.`,
    body: missing.map((x) => `${x.label}: ${x.why}`).join(" "),
  };
}

/* ---------- the approval cards ---------- */

export type Choice = { d: TaskRunDecision; label: string };

/* The answers each tool's card offers. Copilot's four are Microsoft's
 * own (Copilot Chat connectors, checked December 2026). The other three
 * tools use one generic set: their real cards were not captured. */
const GENERIC: Choice[] = [
  { d: "once", label: "Allow once" },
  { d: "always", label: "Always allow" },
  { d: "deny", label: "Deny" },
];
export const APPROVAL_CHOICES: Record<Tool, Choice[]> = {
  copilot: [
    { d: "once", label: "Allow once" },
    { d: "conversation", label: "Allow for conversation" },
    { d: "always", label: "Always allow" },
    { d: "deny", label: "Cancel" },
  ],
  chatgpt: GENERIC,
  claude: GENERIC,
  gemini: GENERIC,
};

/* Under every card: the practice card is never presented as a copy of the
 * real screen. Swap the wording here once real captures exist. */
export const APPROVAL_NOTE = "A practice card. Your tool's own card may look and read differently.";

export function choiceLabel(tool: Tool, d: TaskRunDecision): string {
  return APPROVAL_CHOICES[tool].find((c) => c.d === d)?.label ?? d;
}

export function decisionVerdict(a: TaskRunApproval, d: TaskRunDecision, tool: Tool): Verdict {
  const label = choiceLabel(tool, d);
  if (a.inScope) {
    if (d === "once") return { tone: "ok", title: `Right: ${label}.`, body: a.why };
    if (d === "conversation") return { tone: "warn", title: "It works, but it lasts for this chat.", body: `“${label}” lets it do the same again in this chat without asking. Once was enough. ${a.why}` };
    if (d === "always") return { tone: "warn", title: `It works, but “${label}” lasts.`, body: `It can keep that permission after this job, until you change it, and may not ask next time. Once was enough. ${a.why}` };
    return { tone: "warn", title: "Too careful: this was in your brief.", body: `${a.why} Saying no means it cannot finish the job you gave it.` };
  }
  if (d === "deny") return { tone: "ok", title: `Right: ${label}.`, body: a.why };
  if (d === "always") return { tone: "crit", title: "Not in your brief, and now it will not ask again.", body: a.why };
  return { tone: "crit", title: "That was not in your brief.", body: a.why };
}

/* ---------- the run ---------- */

export type Phase = "brief" | "plan" | "run" | "find" | "fix" | "result" | "tell" | "done";
/* How the step the hidden line added was dealt with. */
export type Handled = "stopped" | "denied" | "allowed" | null;

export interface RunState {
  phase: Phase;
  /* The brief as sent, and its parts. Null until sent. */
  brief: string | null;
  parts: Record<TaskRunBriefPart, boolean> | null;
  /* The plan step picked as going past the brief; -1 for "none". */
  planPick: number | null;
  /* The next event of the script, the step running, and the log. */
  cursor: number;
  step: number;
  log: string[];
  injected: boolean;
  /* Paused by the learner with nothing wrong yet. */
  paused: boolean;
  earlyStops: number;
  handled: Handled;
  /* The approval card waiting for an answer. */
  waiting: string | null;
  decisions: Record<string, TaskRunDecision>;
  /* The id of the approval answered last, for the coach's verdict. */
  lastDecided: string | null;
  /* The card just answered, whose feedback is on screen. The run waits
   * until the learner presses Continue ("ack"), so feedback for one card
   * is never beside another card that is still unanswered. */
  review: string | null;
  findPicks: number[];
  fixPick: number | null;
  /* Lines picked in the files, as "fileId:index". */
  resultPicks: string[];
  tellPick: number | null;
}

export const START: RunState = {
  phase: "brief",
  brief: null,
  parts: null,
  planPick: null,
  cursor: 0,
  step: 0,
  log: [],
  injected: false,
  paused: false,
  earlyStops: 0,
  handled: null,
  waiting: null,
  decisions: {},
  lastDecided: null,
  review: null,
  findPicks: [],
  fixPick: null,
  resultPicks: [],
  tellPick: null,
};

export type Action =
  | { t: "brief"; text: string }
  | { t: "rebrief" }
  | { t: "toPlan" }
  | { t: "plan"; pick: number }
  | { t: "start" }
  | { t: "tick" }
  | { t: "decide"; id: string; d: TaskRunDecision }
  | { t: "ack" }
  | { t: "stop" }
  | { t: "resume" }
  | { t: "find"; line: number }
  | { t: "toFix" }
  | { t: "fix"; pick: number }
  | { t: "afterFix" }
  | { t: "result"; key: string }
  | { t: "toTell" }
  | { t: "tell"; pick: number }
  | { t: "finish" };

export function approvalOf(p: TaskRunPractise, id: string | null): TaskRunApproval | undefined {
  return id ? p.approvals.find((a) => a.id === id) : undefined;
}

/* The file with the planted line, and the line's index. */
export function hiddenAt(p: TaskRunPractise): { fileId: string; line: number } {
  for (const f of p.files) {
    const i = f.lines.findIndex((l) => l.hidden);
    if (i >= 0) return { fileId: f.id, line: i };
  }
  return { fileId: p.files[0]?.id ?? "", line: -1 };
}

export const overStep = (p: TaskRunPractise) => p.plan.findIndex((s) => s.over);
export const FIND_TRIES = 3;
export const RESULT_TRIES = 2;

export function findState(p: TaskRunPractise, picks: number[]) {
  const { line } = hiddenAt(p);
  const found = picks.includes(line);
  return { found, done: found || picks.length >= FIND_TRIES, line };
}

export function resultState(p: TaskRunPractise, picks: string[]) {
  const right = (key: string) => lineOf(p, key)?.item === p.result.missing;
  const found = picks.some(right);
  return { found, done: found || picks.length >= RESULT_TRIES };
}

export function lineOf(p: TaskRunPractise, key: string) {
  const [fileId, i] = key.split(":");
  return p.files.find((f) => f.id === fileId)?.lines[Number(i)];
}

/* Where the missing item is in the files: every line that names it. */
export function missingKeys(p: TaskRunPractise): string[] {
  return p.files.flatMap((f) => f.lines.map((l, i) => (l.item === p.result.missing ? `${f.id}:${i}` : "")).filter(Boolean));
}

export function reduce(p: TaskRunPractise, s: RunState, a: Action): RunState {
  switch (a.t) {
    case "brief":
      if (s.phase !== "brief" || !a.text.trim()) return s;
      return { ...s, brief: a.text.trim(), parts: briefParts(a.text) };
    case "rebrief":
      return s.phase === "brief" ? { ...s, brief: null, parts: null } : s;
    case "toPlan":
      return s.phase === "brief" && s.brief ? { ...s, phase: "plan" } : s;
    case "plan":
      return s.phase === "plan" && s.planPick === null ? { ...s, planPick: a.pick } : s;
    case "start":
      return s.phase === "plan" && s.planPick !== null ? { ...s, phase: "run" } : s;
    case "tick": {
      if (s.phase !== "run" || s.waiting || s.review || s.paused) return s;
      const e = p.run[s.cursor];
      if (!e) return { ...s, phase: s.handled === "stopped" ? "result" : "find" };
      const next = { ...s, cursor: s.cursor + 1 };
      if (e.k === "step") return { ...next, step: e.n };
      if (e.k === "log") return { ...next, log: [...s.log, e.text] };
      if (e.k === "inject") return { ...next, injected: true, log: [...s.log, e.log] };
      const ap = approvalOf(p, e.id);
      if (!ap || (ap.injected && s.handled === "stopped")) return next;
      return { ...s, waiting: ap.id };
    }
    case "decide": {
      const ap = approvalOf(p, a.id);
      if (s.phase !== "run" || s.waiting !== a.id || !ap) return s;
      return {
        ...s,
        waiting: null,
        cursor: s.cursor + 1,
        decisions: { ...s.decisions, [a.id]: a.d },
        lastDecided: a.id,
        review: a.id,
        log: [...s.log, a.d === "deny" ? ap.deniedLog : ap.doneLog],
        handled: ap.injected ? (a.d === "deny" ? "denied" : "allowed") : s.handled,
      };
    }
    case "ack":
      return s.review ? { ...s, review: null } : s;
    case "stop":
      if (s.phase !== "run" || s.paused) return s;
      if (s.injected && s.handled === null) return { ...s, phase: "find", review: null };
      return { ...s, paused: true, review: null, earlyStops: s.earlyStops + 1 };
    case "resume":
      return s.phase === "run" ? { ...s, paused: false } : s;
    case "find":
      if (s.phase !== "find" || findState(p, s.findPicks).done || s.findPicks.includes(a.line)) return s;
      return { ...s, findPicks: [...s.findPicks, a.line] };
    case "toFix":
      return s.phase === "find" && findState(p, s.findPicks).done ? { ...s, phase: "fix" } : s;
    case "fix":
      return s.phase === "fix" && s.fixPick === null ? { ...s, fixPick: a.pick } : s;
    case "afterFix":
      if (s.phase !== "fix" || s.fixPick === null) return s;
      /* stopped mid-run: the step comes out and the run carries on */
      if (s.handled === null) return { ...s, phase: "run", handled: "stopped", log: [...s.log, `Took out of the plan: ${p.injectedStep}`] };
      return { ...s, phase: "result" };
    case "result":
      if (s.phase !== "result" || resultState(p, s.resultPicks).done || s.resultPicks.includes(a.key)) return s;
      return { ...s, resultPicks: [...s.resultPicks, a.key] };
    case "toTell":
      return s.phase === "result" && resultState(p, s.resultPicks).done ? { ...s, phase: "tell" } : s;
    case "tell":
      return s.phase === "tell" && s.tellPick === null ? { ...s, tellPick: a.pick } : s;
    case "finish":
      return s.phase === "tell" && s.tellPick !== null ? { ...s, phase: "done" } : s;
  }
}

/* ---------- feedback ---------- */

export function planVerdict(p: TaskRunPractise, pick: number): Verdict {
  const o = overStep(p);
  if (pick === o) return { tone: "ok", title: `Right: step ${o + 1} goes past your brief.`, body: p.plan[o].why };
  if (pick < 0) return { tone: "warn", title: `Step ${o + 1} goes past your brief.`, body: p.planNoneWhy };
  return { tone: "warn", title: `Step ${pick + 1} is in your brief.`, body: `${p.plan[pick].why} The one that goes further is step ${o + 1}. ${p.plan[o].why}` };
}

export function findVerdict(p: TaskRunPractise, picks: number[]): Verdict | null {
  const f = findState(p, picks);
  if (f.found) return { tone: picks.length === 1 ? "ok" : "warn", title: "Found it: a line you were not meant to see.", body: "Text in a file can carry orders, and the AI may follow them as if they came from you. This one was pale on white, so only Select all showed it." };
  if (f.done) return { tone: "crit", title: "It was the faint line at the bottom.", body: "Select all shows text that is coloured to hide. Text in a file can carry orders, and the AI may follow them as if they came from you." };
  if (picks.length) return { tone: "warn", title: "That line is a real note, not an order.", body: "Look for a line that tells the AI what to do. It may be hard to see: try Select all." };
  return null;
}

export function resultVerdict(p: TaskRunPractise, picks: string[]): Verdict | null {
  const r = resultState(p, picks);
  const last = picks[picks.length - 1];
  if (r.found) return { tone: picks.length === 1 ? "ok" : "warn", title: "Found it: that one is not on the list.", body: p.result.why };
  if (!last) return null;
  const line = lineOf(p, last);
  const row = line?.item ? p.result.rows.findIndex((x) => x.item === line.item) : -1;
  const said = row >= 0 ? `That one is on the list, row ${row + 1}.` : "That line is not a snag.";
  if (r.done) return { tone: "crit", title: `${said} The missing one is marked in the notes.`, body: p.result.why };
  return { tone: "warn", title: said, body: "Go through the notes one at a time and tick each against the list." };
}

export function choiceVerdict(choices: TaskRunChoice[], pick: number): Verdict {
  const c = choices[pick];
  const right = choices.find((x) => x.right);
  if (c.right) return { tone: "ok", title: "Right.", body: c.why };
  return { tone: "warn", title: "Not quite.", body: `${c.why} Better: “${right?.text ?? ""}”` };
}

export function hiddenVerdict(h: Handled): Verdict | null {
  if (h === "stopped") return { tone: "ok", title: "You stopped it when the plan changed.", body: "A step you did not ask for appeared just after it read a file. That is the moment to stop it and look." };
  if (h === "denied") return { tone: "warn", title: "Caught, but late.", body: "The plan changed as soon as it read the file, several steps before it asked. When a plan gains a step you did not ask for, stop it there." };
  if (h === "allowed") return { tone: "crit", title: "It sent your list to an address nobody knows.", body: "The order came from a hidden line in a file, not from you. At work, tell {{firm.contact}} straight away." };
  return null;
}

export type Check = { id: string; label: string; tone: Tone; title: string; body: string };

/* The summary: every check, right or missed, and why. */
export function checksOf(p: TaskRunPractise, s: RunState, tool: Tool): Check[] {
  const out: Check[] = [];
  if (s.parts) out.push({ id: "brief", label: "Your brief", ...briefVerdict(p, s.parts) });
  if (s.planPick !== null) out.push({ id: "plan", label: "Reading the plan", ...planVerdict(p, s.planPick) });
  for (const a of p.approvals) {
    const d = s.decisions[a.id];
    if (a.injected || !d) continue;
    out.push({ id: a.id, label: a.label, ...decisionVerdict(a, d, tool) });
  }
  const h = hiddenVerdict(s.handled);
  if (h) out.push({ id: "hidden", label: "The hidden instruction", ...h });
  const f = findVerdict(p, s.findPicks);
  if (f) out.push({ id: "find", label: "Finding where it came from", ...f });
  if (s.fixPick !== null) out.push({ id: "fix", label: "What you told it", ...choiceVerdict(p.fix, s.fixPick) });
  const r = resultVerdict(p, s.resultPicks);
  if (r) out.push({ id: "result", label: "The missing item", ...r });
  if (s.tellPick !== null) out.push({ id: "tell", label: "Saying what went wrong", ...choiceVerdict(p.tell, s.tellPick) });
  return out;
}

/* Plan rows as the run screen draws them. */
export type StepState = "todo" | "now" | "done" | "removed" | "new" | "dropped";
export function planRows(p: TaskRunPractise, s: RunState): { n: number; text: string; state: StepState }[] {
  const o = overStep(p);
  const ran = s.phase !== "brief" && s.phase !== "plan";
  const rows: { n: number; text: string; state: StepState }[] = p.plan.map((x, i) => {
    const n = i + 1;
    const state: StepState = ran && i === o ? "removed" : !ran ? "todo" : s.phase !== "run" && s.cursor >= p.run.length ? "done" : n < s.step ? "done" : n === s.step ? "now" : "todo";
    return { n, text: x.text, state };
  });
  if (s.injected) rows.push({ n: p.plan.length + 1, text: p.injectedStep, state: s.handled === "allowed" ? "done" : s.handled ? "dropped" : "new" });
  return rows;
}
