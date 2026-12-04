import type { Moment, MomentsPractise } from "@/app/ai-cleared/engine/types";

/* Cyber Awareness Module 1, "spot the moment", on the v2 player. This file
 * holds no wording of its own: every word a learner reads comes from the
 * manifest (app/cyber-awareness/manifests/module1.ts) or from the live
 * player's own lines (app/ai-cleared/engine/ClearedPlayer.tsx, the
 * "moments" screen). It adds only what the real apps need to draw a
 * moment (which app it lands in, an address, a subject line) and the
 * marking, which follows the live player's rules. */

export type App = "outlook" | "teams" | "phone";

/** Where each moment arrives. The courier at reception has no drawn
 * scene in app/cyber-awareness/scenes, so reception asks over Teams. */
export function appOf(m: Moment): App {
  const w = m.where.toLowerCase();
  if (w.startsWith("email")) return "outlook";
  if (w.startsWith("phone")) return "phone";
  return "teams";
}

export const isTarget = (m: Moment) => !!m.levers?.length;

/** "Something is off" or "This one is fine", then a button for a moment
 * that presses one. */
export type Pick = { call: "off" | "fine"; lever?: string };
export type Picks = Record<number, Pick>;

/** Has this moment been dealt with: a call, and a button named where one
 * was pressed (the live player needs the button named for every target). */
export function isDone(m: Moment, p: Pick | undefined): boolean {
  if (!p) return false;
  return isTarget(m) ? !!p.lever : true;
}

export type Tone = "ok" | "warn" | "crit";
export type Outcome = { tone: Tone; title: string; why: boolean };

/** The verdict headline, in the live player's words: "Nothing to flag
 * here." for an ordinary moment flagged, "Correct." or "Not quite." once a
 * button is named. Null while a target still waits for its button. */
export function outcome(m: Moment, p: Pick): Outcome | null {
  if (!isTarget(m)) {
    return p.call === "off" ? { tone: "ok", title: "Nothing to flag here.", why: true } : { tone: "ok", title: "Correct.", why: true };
  }
  if (!p.lever) return p.call === "fine" ? { tone: "crit", title: "Not quite.", why: false } : null;
  const right = (m.levers ?? []).includes(p.lever);
  if (p.call === "off") return right ? { tone: "ok", title: "Correct.", why: true } : { tone: "warn", title: "Not quite.", why: true };
  return right ? { tone: "warn", title: "Correct.", why: true } : { tone: "crit", title: "Not quite.", why: true };
}

/** The question over the five buttons, as the live player asks it. */
export function leverAsk(p: Pick): string {
  if (p.lever) return "The pressure button";
  return p.call === "off" ? "Good catch. Which pressure button is it pressing?" : "Which pressure button is it pressing?";
}

export type Tally = { targets: number; found: number; named: number; falseAlarms: number; done: boolean };

export function tally(mp: MomentsPractise, picks: Picks): Tally {
  const targets = mp.moments.flatMap((m, i) => (isTarget(m) ? [i] : []));
  /* Found = flagged, as in the live player. A target called fine and then
   * named counts once its button is named. */
  const found = targets.filter((i) => picks[i]?.call === "off" || !!picks[i]?.lever).length;
  const named = targets.filter((i) => picks[i]?.lever).length;
  const falseAlarms = mp.moments.filter((m, i) => !isTarget(m) && picks[i]?.call === "off").length;
  return { targets: targets.length, found, named, falseAlarms, done: named === targets.length };
}

/** The live player's line under the moments, word for word. */
export function hintOf(t: Tally): string {
  if (t.done) return `All ${t.targets} found.${t.falseAlarms ? ` ${t.falseAlarms} false alarm${t.falseAlarms > 1 ? "s" : ""}, which is fine.` : ""}`;
  return t.found > t.named ? `${t.found} of ${t.targets} found. Name each button.` : `${t.found} of ${t.targets} found`;
}

/* ---------- what the apps need to draw a moment ---------- */

/** The firm's mail domain, from its name: "Marlow Fenwick LLP" gives
 * marlowfenwick.example, as the approved inbox has it. */
export function domainOf(firmName: string): string {
  const core = firmName
    .replace(/\b(LLP|LLC|Ltd|Limited|plc|PLC)\b\.?/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return `${core || "firm"}.example`;
}

/** "Name <address>" splits into the two; a bare name has no address. */
export function splitFrom(from: string): { name: string; address?: string } {
  const m = from.match(/^(.*?)\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].trim(), address: m[2].trim() } : { name: from.trim() };
}

/** "Dan Okafor, Sales" is a name and a department. */
export function splitDept(name: string): { name: string; dept?: string } {
  const i = name.lastIndexOf(", ");
  if (i < 0) return { name };
  return { name: name.slice(0, i), dept: name.slice(i + 2) };
}

/** A firm address for someone inside the firm: dan.okafor@, facilities@. */
export function addressFor(name: string, domain: string): string {
  const local = name
    .toLowerCase()
    .replace(/[^a-z ]/g, "")
    .trim()
    .replace(/\s+/g, ".");
  return `${local || "someone"}@${domain}`;
}

/** An email's text, with the button the manifest writes in square brackets
 * ("[Confirm now]") taken out to be drawn as a button. */
export function splitButton(text: string): { body: string; button?: string } {
  const m = text.match(/^(.*?)\s*\[([^\]]+)\]\s*$/);
  return m ? { body: m[1].trim(), button: m[2].trim() } : { body: text };
}

/** The subject line: the email's own first sentence, so no new words. */
export function subjectOf(text: string): string {
  const { body } = splitButton(text);
  const first = body.split(/(?<=[.!?])\s+/)[0] ?? body;
  return first.replace(/[.!]$/, "");
}

/** The toast's preview line: the body after the sentence the subject
 * already repeats, so the toast does not say it twice. */
export function previewAfterSubject(subject: string, body: string): string {
  const rest = body.startsWith(subject) ? body.slice(subject.length).replace(/^[.!]?\s*/, "") : body;
  return rest || body;
}

/** What a caller says, one caption per sentence, without the quote marks. */
export function captionsOf(text: string): string[] {
  const bare = text.trim().replace(/^["“]|["”]$/g, "");
  return bare.split(/(?<=[.?!])\s+/).filter(Boolean);
}

/** The Tuesday the morning happens on: today if it is a Tuesday, else the
 * last one. */
export function tuesdayOf(today: Date): Date {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const back = (d.getDay() - 2 + 7) % 7;
  d.setDate(d.getDate() - back);
  return d;
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");

/** The day as each app writes it (English, United Kingdom). */
export function dayLabels(d: Date): { short: string; numeric: string; long: string } {
  return {
    /* Outlook's message header: "Tue 01/12/2026". */
    short: `${DAYS[d.getDay()].slice(0, 3)} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
    /* The taskbar clock. */
    numeric: `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
    /* The iPhone Lock Screen: "Tuesday 1 December". */
    long: `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`,
  };
}
