/* How each extension surface is marked. Pure functions over the part's data
 * and the learner's picks (plain JSON, as the save keeps them), so the
 * marking can be tested on its own (marking.test.ts) and every surface marks
 * the same way.
 *
 * The house rule from the module: a check that is not right marks the wrong
 * picks, and says something is missing, but never reveals the full answer. */

import type { BucketItem, BucketKey, ComposeSlot, LogLine, OrderCard, PickOption, ReflectionQuestion } from "./types";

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

/** The log audit. `flags` maps a line index to the rule picked for it ("" while
 *  it is flagged with no rule chosen yet); a line that is not flagged is absent. */
export function markLog(lines: readonly LogLine[], flags: IndexPicks<string>) {
  const flagged = lines.filter((_, i) => flags[String(i)] !== undefined).length;
  const wrongFlags: number[] = []; // a line that was fine, flagged
  const wrongRules: number[] = []; // a broken line, flagged with the wrong rule (or none yet)
  let missed = 0; // broken lines not flagged at all
  lines.forEach((ln, i) => {
    const f = flags[String(i)];
    if (!ln.rule) {
      if (f !== undefined) wrongFlags.push(i);
    } else if (f === undefined) missed += 1;
    else if (f !== ln.rule) wrongRules.push(i);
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
    else if (f !== "" && f !== ln.rule) out[String(i)] = { kind: "rule", text: ln.clue ?? "Read the line again: which rule did it really break?" };
  });
  return out;
}

/** The order cards. `order` lists card indexes top to bottom. */
export function markOrder(cards: readonly OrderCard[], order: readonly number[]) {
  const wrongPositions = order.flatMap((cardIndex, pos) => (cards[cardIndex]?.step === pos ? [] : [pos]));
  const complete = order.length === cards.length && new Set(order).size === cards.length;
  return { wrongPositions, solved: complete && wrongPositions.length === 0 };
}

/** A starting order for the cards that is never already right (a shuffle that
 *  happens to land in order would be a free pass). `random` is injectable for tests. */
export function scrambledOrder(n: number, random: () => number = Math.random): number[] {
  const idx = Array.from({ length: n }, (_, i) => i);
  if (n < 2) return idx;
  for (let tries = 0; tries < 20; tries++) {
    const r = [...idx];
    for (let i = r.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [r[i], r[j]] = [r[j], r[i]];
    }
    if (r.some((v, i) => v !== i)) return r;
  }
  // A stubborn random source: reverse is never in order for n >= 2.
  return idx.reverse();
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
