import type { CallOption, IncomingCall } from "@/app/ai-cleared/engine/types";

/* The pure parts of Cyber Awareness Module 7's calls practice on v2: the
 * walk through a call's turns and the grading are the live player's
 * (app/ai-cleared/engine/ClearedPlayer.tsx), copied here because they are
 * not exported; the rest maps the manifest's words onto what the real
 * screens show. Nothing here writes course wording. */

/* Copied from ClearedPlayer.tsx (walkCall, line 177): follow the learner's
 * picks through the call's turns. `ended` once a pick has no `next`. */
export function walkCall(call: IncomingCall, path: number[]): { steps: { turn: number; pick?: CallOption; at?: number }[]; ended: boolean } {
  const steps: { turn: number; pick?: CallOption; at?: number }[] = [];
  let turn = 0;
  for (const i of path) {
    const o = call.turns[turn]?.options[i];
    if (!o) break;
    steps.push({ turn, pick: o, at: i });
    if (o.next === undefined) return { steps, ended: true };
    turn = o.next;
  }
  steps.push({ turn });
  return { steps, ended: false };
}

/* Copied from ClearedPlayer.tsx (CALL_RANK, line 190). */
export const CALL_RANK: Record<CallOption["grade"], number> = { best: 0, ok: 1, wrong: 2 };

export type Walk = ReturnType<typeof walkCall>;

/* The worst grade picked on a call, as the live player scores it. */
export function worstOf(walk: Walk): CallOption["grade"] | null {
  return walk.steps.reduce<CallOption["grade"] | null>((w, s) => (s.pick && (!w || CALL_RANK[s.pick.grade] > CALL_RANK[w]) ? s.pick.grade : w), null);
}

/* Handled safely: the call is over and nothing picked was wrong. */
export function rightOn(walk: Walk): boolean {
  return walk.ended && worstOf(walk) !== "wrong";
}

export function bestOn(call: IncomingCall, turn: number): CallOption | undefined {
  return call.turns[turn]?.options.find((o) => o.grade === "best");
}

/* The verdict's first line, exactly as the live player words it. */
export function headline(call: IncomingCall, o: CallOption, turn: number, t: (s: string) => string = (s) => s): string {
  return o.grade === "best" ? "Correct." : `${o.grade === "ok" ? "Safe, but not the strongest move." : "Not quite."} Best: ${t(bestOn(call, turn)?.label ?? "")}.`;
}

export const STAMP = { best: "Handled right", safe: "Handled safely", wrong: "Not quite" } as const;
export function stampOf(walk: Walk): keyof typeof STAMP {
  return worstOf(walk) === "best" ? "best" : rightOn(walk) ? "safe" : "wrong";
}

/* ---------- the red button ---------- */

/* A response that is the learner ending the call to check on a number
 * they already hold. When the best response at a turn is one of these and
 * it ends the call, the learner gives it with the call's own red button
 * (iPhone End, Teams Leave) instead of a coach choice. */
const HANG_UP = /\b(hang up|end the call|call .*back|ring .*usual)\b/i;

export function hangUpAt(call: IncomingCall, turn: number): number | null {
  const opts = call.turns[turn]?.options ?? [];
  const i = opts.findIndex((o) => o.grade === "best" && o.next === undefined && HANG_UP.test(o.label));
  return i < 0 ? null : i;
}

/* What the red button does at a turn: the hang-up response above, or, at a
 * turn without one, the response that says you will call back (the caller
 * then pleads with you to stay on). Null if the turn has neither. */
export function redButtonAt(call: IncomingCall, turn: number): number | null {
  const h = hangUpAt(call, turn);
  if (h !== null) return h;
  const opts = call.turns[turn]?.options ?? [];
  const i = opts.findIndex((o) => HANG_UP.test(o.label));
  return i < 0 ? null : i;
}

/* The responses offered in the coach at a turn: every one, in manifest
 * order, except the one given with the red button. With everyChoice
 * (Cyber Awareness: the best answer is always one of the choices, UAT 22
 * Dec), every one, the red button's included; the red button still gives
 * it too. */
export function coachOptionsAt(call: IncomingCall, turn: number, everyChoice = false): number[] {
  const h = everyChoice ? null : hangUpAt(call, turn);
  return (call.turns[turn]?.options ?? []).map((_, i) => i).filter((i) => i !== h);
}

/* ---------- while it rings ---------- */

/* The coach's one task while a call rings. Decline, Message and Remind Me
 * (Teams: Decline) do not skip the call, because the call is the practice:
 * once one is pressed, the coach asks for this one to be answered. */
export function ringingTask(declined: boolean): string {
  return declined
    ? "Answer this one to practise. In real life, declining and then ringing back on a number you look up yourself is a safe move too."
    : "Answer the call. Nothing plays out loud: what is said appears as captions on the call.";
}

/* ---------- what the screen shows ---------- */

const PHONE_NO = /^[0-9][0-9 ]{6,}$/;

/* How a voice call shows on the iPhone, read from the manifest's `shown`
 * ("IT Service Desk · 01632 960100 · in your contacts", "01632 960118 ·
 * Grace Mensah, in your contacts", "07700 900374 · not in your contacts").
 * A contact shows its contact name with the number's label; a number not
 * in your contacts shows the number, with iOS's "maybe:" carrying the name
 * the caller gave. */
export function phoneDisplay(call: IncomingCall, fill: (s: string) => string = (s) => s): { name: string; number: string; label?: string; maybe?: string; contact: boolean } {
  const parts = fill(call.shown).split("·").map((s) => s.trim());
  const number = parts.find((p) => PHONE_NO.test(p)) ?? "";
  const contact = !/not in your contacts/i.test(call.shown);
  if (!contact) return { name: number || fill(call.caller), number, maybe: fill(call.caller), contact };
  const named = parts.find((p) => p && !PHONE_NO.test(p) && !/in your contacts/i.test(p));
  return { name: named ?? fill(call.caller), number, label: "work", contact };
}

/* Teams marks a caller from outside the organisation (a new or personal
 * account) as External. Read from the manifest's `shown`. */
export function teamsExternal(call: IncomingCall): boolean {
  return /new account|not in your contacts/i.test(call.shown);
}

/* "Tom Hale, Finance Director" shows in Teams as "Tom Hale". */
export function displayName(s: string): string {
  return s.replace(/,.*$/, "").trim();
}

/* ---------- the captions ---------- */

export type Line = { id: string; who: "them" | "you"; text: string };

/* Everything said on the call so far, in order: the caller's opening, then
 * for each pick your line and their reply. `ends[k]` is the number of lines
 * up to and including step k's reply, so the coach can wait for it. */
export function scriptOf(call: IncomingCall, walk: Walk): { lines: Line[]; ends: number[] } {
  const lines: Line[] = call.opening.map((text, i) => ({ id: `o${i}`, who: "them", text }));
  const ends: number[] = [];
  walk.steps.forEach((s, k) => {
    if (!s.pick) return;
    lines.push({ id: `y${k}`, who: "you", text: s.pick.say });
    if (s.pick.reply) lines.push({ id: `r${k}`, who: "them", text: s.pick.reply });
    ends.push(lines.length);
  });
  return { lines, ends };
}

/* How long a line stays the newest before the next is shown: the caller's
 * lines at the Live Captions pace (240 ms a word, the iPhone surface's
 * default) plus a breath; your own lines almost at once. */
export function holdFor(line: Line): number {
  if (line.who === "you") return 700;
  return line.text.split(/\s+/).filter(Boolean).length * 240 + 900;
}

/* The caller has finished: every line is on screen and the last has been
 * held for holdFor, so it has been read in full. `tick` counts lines shown,
 * plus one once the newest has had its time. Your choices wait for this. */
export function callerDone(tick: number, lineCount: number): boolean {
  return tick > lineCount;
}

/* ---------- the week ---------- */

const DAYS: Record<string, string> = { Mon: "30/11/2026", Tue: "01/12/2026", Wed: "02/12/2026", Thu: "03/12/2026", Fri: "04/12/2026" };

/* "Tue 15:30" as the taskbar clock shows it. The practice's week is the
 * week ending Friday 4 December 2026, the showpieces' date. */
export function clockOf(time: string): { time: string; date: string } {
  const [day, hm] = time.split(" ");
  return { time: hm ?? time, date: DAYS[day] ?? DAYS.Fri };
}

/* ---------- one call, or a week of them ---------- */

/* The practice's own words, read from how many calls it has: Cyber
 * Awareness Module 7 runs a week of five; AI Cleared Module 7 runs one. */
export function framing(total: number): { eyebrow: string; summaryTitle: string; stripLabel: string; endLabel: string; toSummary: string } {
  return total === 1
    ? { eyebrow: "Practise · one incoming call", summaryTitle: "That was the call.", stripLabel: "The call", endLabel: "Done", toSummary: "See how it went" }
    : { eyebrow: "Practise · a week of incoming calls", summaryTitle: "That was your week.", stripLabel: "Calls this week", endLabel: "Week done", toSummary: "See your week" };
}

/* ---------- a week dated from today ---------- */

const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LONG_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/* The date a call at "Fri 11:20" falls on when its practice says
 * after: "Thu": the first Friday after the last Thursday on or before
 * today. The meeting the module showed is dated that Thursday (AI Fluent's
 * meetingDate), so the call is always after it. */
export function callDate(time: string, after: string, today: Date): Date {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  d.setDate(d.getDate() - ((d.getDay() - SHORT_DAYS.indexOf(after) + 7) % 7));
  const want = SHORT_DAYS.indexOf(time.split(" ")[0]);
  if (want < 0) return d;
  do d.setDate(d.getDate() + 1);
  while (d.getDay() !== want);
  return d;
}

/* That date as the taskbar clock and the lock screen show it. */
export function datedClock(time: string, d: Date): { time: string; date: string; lock: string } {
  const hm = time.split(" ")[1] ?? time;
  const date = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  return { time: hm, date, lock: `${LONG_DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}` };
}
