/* How each extension surface is marked. Pure functions over the part's data
 * and the learner's picks (plain JSON, as the save keeps them), so the
 * marking can be tested on its own (marking.test.ts) and every surface marks
 * the same way.
 *
 * The house rule from the module: a check that is not right marks the wrong
 * picks, and says something is missing, but never reveals the full answer. */

import type { BucketItem, BucketKey, ComposeSlot, ExtensionPart, LogLine, OrderCard, PickOption, ProbeField, ReflectionQuestion } from "./types";

/** Picks keyed by item index (as a string, because the save is JSON). */
export type IndexPicks<T> = Record<string, T>;

export function markBuckets(items: readonly BucketItem[], picks: IndexPicks<BucketKey>) {
  const allPicked = items.every((_, i) => !!picks[String(i)]);
  const wrong = items.flatMap((it, i) => (picks[String(i)] && picks[String(i)] !== it.bucket ? [i] : []));
  return { allPicked, wrong, solved: allPicked && wrong.length === 0 };
}

/** Pick-all-that-apply: `picked` holds option indexes. */
export function markPickAll(options: readonly PickOption[], picked: readonly number[]) {
  const set = new Set(picked);
  const wrongPicks = options.flatMap((o, i) => (set.has(i) && !o.correct ? [i] : []));
  const missing = options.filter((o, i) => o.correct && !set.has(i)).length;
  return { wrongPicks, missing, solved: set.size > 0 && wrongPicks.length === 0 && missing === 0 };
}

const COUNT_WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six"];

/** What a pick-all check says when it is not right yet: how many picks do not
 *  belong (one, two, ...), or that one is missing. Never which ones are missing. */
export function pickAllMessage(m: { wrongPicks: readonly number[]; missing: number }): string {
  const n = m.wrongPicks.length;
  if (n === 1) return "One of your picks does not belong. See why, then change it.";
  if (n > 1) return `${COUNT_WORDS[n] ?? n} of your picks do not belong. See why, then change them.`;
  return "Not the full set yet: at least one is missing.";
}

/** Whether this rule is one the line really breaks (LogLine.also holds a second). */
export const namesRule = (ln: LogLine, rule: string | undefined): boolean => rule !== undefined && (rule === ln.rule || rule === ln.also);

/** The log audit. `flags` maps a line index to the rule picked for it ("" while
 *  it is flagged with no rule chosen yet); a line that is not flagged is absent. */
export function markLog(lines: readonly LogLine[], flags: IndexPicks<string>) {
  const flagged = lines.filter((_, i) => flags[String(i)] !== undefined).length;
  const wrongFlags: number[] = []; // a line that was fine, flagged
  const wrongRules: number[] = []; // a broken line, flagged with the wrong rule (or none yet)
  let missed = 0; // broken lines not flagged at all
  // Groups of lines (LogLine.together) with at least one line flagged: the rest may be left.
  const found = new Set(lines.flatMap((ln, i) => (ln.together && flags[String(i)] !== undefined ? [ln.together] : [])));
  const counted = new Set<string>();
  lines.forEach((ln, i) => {
    const f = flags[String(i)];
    if (!ln.rule) {
      if (f !== undefined) wrongFlags.push(i);
    } else if (f === undefined) {
      if (ln.together && (found.has(ln.together) || counted.has(ln.together))) return;
      if (ln.together) counted.add(ln.together);
      missed += 1;
    }
    else if (!namesRule(ln, f)) wrongRules.push(i);
  });
  const unnamed = lines.filter((_, i) => flags[String(i)] === "").length;
  return { flagged, unnamed, wrongFlags, wrongRules, missed, solved: wrongFlags.length === 0 && wrongRules.length === 0 && missed === 0 };
}

export type LogFeedback = { kind: "fine" | "rule"; text: string };

/** What a checked log says under each wrong flag (UAT 12-28: both mistakes used
 *  to look the same). A fine line flagged at all says why it is fine (its note).
 *  A slip flagged with the wrong rule gets its clue, which points at what to
 *  look at without naming the rule. A slip with no rule picked yet gets
 *  nothing here: the counter already asks for the rule. */
export function logFeedback(lines: readonly LogLine[], flags: IndexPicks<string>): IndexPicks<LogFeedback> {
  const out: IndexPicks<LogFeedback> = {};
  lines.forEach((ln, i) => {
    const f = flags[String(i)];
    if (f === undefined) return;
    if (!ln.rule) out[String(i)] = { kind: "fine", text: ln.note };
    else if (f !== "" && !namesRule(ln, f)) out[String(i)] = { kind: "rule", text: ln.clue ?? "Read the line again: which rule did it really break?" };
  });
  return out;
}

/** How a line looks in the log audit. "picked": flagged and not judged, so
 *  neither right nor wrong. Only a check gives "right", "wrong" (a fine line,
 *  flagged) or "wrongRule" (right to flag, wrong rule); a flag with no rule
 *  yet is still only picked. Once solved, a line is "caught" or "ok". */
export type LogLineState = "picked" | "right" | "wrong" | "wrongRule" | "caught" | "ok";
export function logLineState(ln: LogLine, flag: string | undefined, checked: boolean, solved: boolean): LogLineState | undefined {
  if (solved) return ln.rule ? "caught" : "ok";
  if (flag === undefined) return undefined;
  if (!checked) return "picked";
  if (!ln.rule) return "wrong";
  if (flag === "") return "picked";
  return namesRule(ln, flag) ? "right" : "wrongRule";
}

/** The order cards. `order` lists card indexes top to bottom. */
export function markOrder(cards: readonly OrderCard[], order: readonly number[]) {
  const wrongPositions = order.flatMap((cardIndex, pos) => (cards[cardIndex]?.step === pos ? [] : [pos]));
  const complete = order.length === cards.length && new Set(order).size === cards.length;
  return { wrongPositions, solved: complete && wrongPositions.length === 0 };
}

/** A starting order for the cards that is never already right (a shuffle that
 *  happens to land in order would be a free pass). `random` is injectable for tests. */
export function scrambledOrder(n: number, random: () => number = Math.random, alreadyRight?: (order: number[]) => boolean): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return idx;
  for (let tries = 0; tries < 20; tries++) {
    const r = [...idx];
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    // The cards are not always stored in the right order, so a deal can land on
    // the answer by chance: deal again when it does.
    if (r.some((v, i) => v !== i) && !alreadyRight?.(r)) return r;
  }
  // A stubborn random source: reverse is never in order for n >= 2.
  const back = idx.reverse();
  // Reversed can be the answer too: then move the first card to the end.
  return alreadyRight?.(back) ? [...back.slice(1), back[0]] : back;
}

/** Which place (A, B, C...) the right line takes in each slot of a note, dealt
 *  so every place is used about equally and never follows a pattern. Shuffling
 *  each slot on its own could land the right line on A four slots running
 *  (UAT sheet 14). `sizes` is how many options each slot has. */
export function dealSeats(sizes: readonly number[], random: () => number = Math.random): number[] {
  const mix = <T,>(a: readonly T[]): T[] => {
    const r = [...a];
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    return r;
  };
  const most = Math.max(1, ...sizes);
  const seats: number[] = [];
  while (seats.length < sizes.length) seats.push(...mix(Array.from({ length: most }, (_, i) => i)));
  return mix(seats.slice(0, sizes.length)).map((s, i) => s % Math.max(1, sizes[i]));
}

/** The same option order with option `right` moved to place `seat`. */
export function seatRight(order: readonly number[], right: number, seat: number): number[] {
  const at = order.indexOf(right);
  if (at < 0 || !Number.isInteger(seat) || seat < 0 || seat >= order.length) return [...order];
  const r = [...order];
  [r[at], r[seat]] = [r[seat], r[at]];
  return r;
}

/** Move one card up (-1) or down (+1) in the order. Out-of-range moves change nothing. */
export function moveCard(order: readonly number[], pos: number, dir: -1 | 1): number[] {
  const to = pos + dir;
  if (pos < 0 || pos >= order.length || to < 0 || to >= order.length) return [...order];
  const r = [...order];
  [r[pos], r[to]] = [r[to], r[pos]];
  return r;
}

/** The note built from slots. `picks` maps a slot index to the option index chosen. */
export function markCompose(slots: readonly ComposeSlot[], picks: IndexPicks<number>) {
  const allPicked = slots.every((_, i) => Number.isInteger(picks[String(i)]));
  const wrong = slots.flatMap((s, i) => {
    const p = picks[String(i)];
    return Number.isInteger(p) && !s.options[p]?.correct ? [i] : [];
  });
  return { allPicked, wrong, solved: allPicked && wrong.length === 0 };
}

export type NoteLine = { kind: "text"; text: string } | { kind: "gap"; label: string } | { kind: "none" };

/** The note as it reads so far, one entry per slot: the picked sentence, a gap
 *  for a slot not filled yet, or nothing at all for a "leave it out" pick
 *  (UAT 12-28: that choice used to print its own words in the email). */
export function noteLines(slots: readonly ComposeSlot[], picks: IndexPicks<number>): NoteLine[] {
  return slots.map((s, i) => {
    const p = picks[String(i)];
    const o = Number.isInteger(p) ? s.options[p] : undefined;
    if (!o) return { kind: "gap", label: s.label };
    return o.leaveOut ? { kind: "none" } : { kind: "text", text: o.text };
  });
}

/** The reflection. `tries` maps a question index to the option indexes picked,
 *  in order. A question is answered once its correct option has been picked;
 *  it was right first time when that was the only pick. */
export function reflectionScore(questions: readonly ReflectionQuestion[], tries: IndexPicks<number[]>) {
  let answered = 0;
  let firstTry = 0;
  questions.forEach((q, i) => {
    const t = Array.isArray(tries[String(i)]) ? tries[String(i)] : [];
    const right = q.options.findIndex((o) => o.correct);
    const at = t.indexOf(right);
    if (right < 0 || at < 0) return;
    answered += 1;
    if (at === 0) firstTry += 1;
  });
  return { total: questions.length, answered, firstTry, done: questions.length > 0 && answered === questions.length };
}

/** The right answers, for "stuck? reveal". */
export const reveal = {
  buckets: (items: readonly BucketItem[]): IndexPicks<BucketKey> => Object.fromEntries(items.map((it, i) => [String(i), it.bucket])),
  log: (lines: readonly LogLine[]): IndexPicks<string> => Object.fromEntries(lines.flatMap((ln, i) => (ln.rule ? [[String(i), ln.rule]] : []))),
  order: (cards: readonly OrderCard[]): number[] => cards.map((c, i) => ({ c, i })).sort((a, b) => a.c.step - b.c.step).map((x) => x.i),
  compose: (slots: readonly ComposeSlot[]): IndexPicks<number> => Object.fromEntries(slots.map((s, i) => [String(i), Math.max(0, s.options.findIndex((o) => o.correct))])),
  pickAll: (options: readonly PickOption[]): number[] => options.flatMap((o, i) => (o.correct ? [i] : [])),
};

/* ---------- work it out and type it ("answer") ---------- */

type AnswerPart = Extract<ExtensionPart, { kind: "answer" }>;

export type AnswerMark =
  | { state: "blank" }
  | { state: "right" }
  /** Right letters, wrong capitals, on an answer where capitals matter. */
  | { state: "case"; note: string }
  /** A likely wrong answer, with its own note. */
  | { state: "near"; note: string }
  | { state: "wrong"; note: string };

export const CASE_NOTE = "Right answer, wrong capitals. Type it exactly as the document writes it.";
export const ANSWER_BLANK = "Not answered yet: type your answer in the box, then check it.";

/** An answer as compared: no spaces round it or doubled inside it, no quotes or
 *  angle brackets wrapped round it, and no full stop at the end (people end a
 *  typed answer like a sentence). */
export function tidyAnswer(v: string): string {
  let t = v.trim().replace(/\s+/g, " ");
  t = t.replace(/^["'<“‘]+|["'>”’]+$/g, "").trim();
  if (t.endsWith(".")) t = t.slice(0, -1).trimEnd();
  return t;
}

/** How a typed answer is marked: blank, right, right but for capitals, a
 *  likely mistake with its own note, or any other wrong answer. */
export function markAnswer(part: Pick<AnswerPart, "accept" | "caseSensitive" | "near" | "miss">, value: string): AnswerMark {
  const t = tidyAnswer(value);
  if (!t) return { state: "blank" };
  const same = (a: string, b: string) => (part.caseSensitive ? a === b : a.toLowerCase() === b.toLowerCase());
  if (part.accept.some((a) => same(tidyAnswer(a), t))) return { state: "right" };
  if (part.caseSensitive && part.accept.some((a) => tidyAnswer(a).toLowerCase() === t.toLowerCase())) return { state: "case", note: CASE_NOTE };
  const near = part.near.find((n) => tidyAnswer(n.answer).toLowerCase() === t.toLowerCase());
  if (near) return { state: "near", note: near.note };
  return { state: "wrong", note: part.miss };
}

/* ---------- send a request and read the reply ("probe") ---------- */

type ProbePart = Extract<ExtensionPart, { kind: "probe" }>;

/** A request no reply matched: the part's fallback answers it. */
export const PROBE_FALLBACK = -1;
/** A request that changed more than one value at once (see ProbePart.oneAtATime). */
export const PROBE_MANY = -2;

/** The values a probe starts on: each field's first option. */
export function probeStart(part: Pick<ProbePart, "fields">): Record<string, string> {
  return Object.fromEntries(part.fields.map((f) => [f.key, f.options[0] ?? ""]));
}

/** The options of a field the learner can see: all of them, less any still to be
 *  found (ProbeField.found). `sent` is every request sent so far. */
export function probeOptions(field: Pick<ProbeField, "key" | "options" | "found">, sent: readonly Record<string, string>[]): string[] {
  const hide = field.found;
  if (!hide || sent.some((v) => Object.entries(hide.when).every(([k, want]) => v[k] === want))) return field.options;
  return field.options.filter((o) => !hide.options.includes(o) || sent.some((v) => v[field.key] === o));
}

/** The fields whose value differs from where it started. */
export function probeChanged(part: Pick<ProbePart, "fields">, values: Record<string, string>): string[] {
  const start = probeStart(part);
  return part.fields.filter((f) => (values[f.key] ?? start[f.key]) !== start[f.key]).map((f) => f.key);
}

/** Which reply answers these values: a reply index, PROBE_MANY or PROBE_FALLBACK. */
export function probeAnswer(part: Pick<ProbePart, "fields" | "replies" | "oneAtATime">, values: Record<string, string>): number {
  const v = { ...probeStart(part), ...values };
  if (part.oneAtATime && probeChanged(part, v).length > 1) return PROBE_MANY;
  const i = part.replies.findIndex((r) => Object.entries(r.when).every(([k, want]) => v[k] === want));
  return i < 0 ? PROBE_FALLBACK : i;
}

/** How far the proof has got: `got` is every reply received so far. */
export function probeProof(part: Pick<ProbePart, "replies">, got: readonly number[]) {
  const needed = part.replies.flatMap((r, i) => (r.needed ? [i] : []));
  const found = needed.filter((i) => got.includes(i)).length;
  return { needed: needed.length, found, solved: needed.length > 0 && found === needed.length };
}

/** One request in the list of requests sent: every value it carried, changed or
 *  not, so the list always says which account sent it (UAT sheet 14). */
export function probeSummary(part: Pick<ProbePart, "fields">, values: Record<string, string>): string {
  const v = { ...probeStart(part), ...values };
  return part.fields.map((f) => `${f.label} ${v[f.key]}`).join(" · ");
}

/** "POST /api/order", with any {key} in the path filled in. */
export function probePath(part: Pick<ProbePart, "path" | "fields">, values: Record<string, string>): string {
  const v = { ...probeStart(part), ...values };
  return part.path.replace(/\{(\w+)\}/g, (_, k: string) => v[k] ?? "");
}

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** base64 of plain text, the same on the server, in the browser and in tests
 *  (the practice values are plain ASCII). */
export function base64(text: string): string {
  const bytes = Array.from(new TextEncoder().encode(text));
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a, b, c] = [bytes[i], bytes[i + 1], bytes[i + 2]];
    const n = (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (b === undefined ? "=" : B64[(n >> 6) & 63]) + (c === undefined ? "=" : B64[n & 63]);
  }
  return out;
}

/** A field's value as it goes in the request (encoded where the field says so). */
export function probeSent(field: Pick<ProbeField, "encode">, value: string): string {
  return field.encode === "base64" ? base64(value) : value;
}

/** "stuck? reveal" on a probe: one request for each reply the proof needs,
 *  each changing only what that reply names. */
export function probeReveal(part: Pick<ProbePart, "fields" | "replies">): { values: Record<string, string>; reply: number }[] {
  return part.replies.flatMap((r, i) => (r.needed ? [{ values: { ...probeStart(part), ...r.when }, reply: i }] : []));
}
