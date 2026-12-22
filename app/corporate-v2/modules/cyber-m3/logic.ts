/* Cyber Awareness Module 3, the `phone` practice: pure helpers, no React,
 * tested on their own (logic.test.ts). Everything the learner reads comes
 * from the manifest (app/cyber-awareness/manifests/module3.ts); this file
 * only works out where each moment lands (lock screen, Authenticator,
 * WhatsApp, Safari, the laptop behind) and marks the answer with the live
 * player's own wording (ClearedPlayer.tsx, the "phone" screen). */

import type { PhoneAction, PhoneEvent, PhonePractise } from "@/app/ai-cleared/engine/types";

/** What kind of moment this is, by the app the manifest names. */
export type MomentKind = "auth" | "passkey" | "alert";

export function momentKind(ev: PhoneEvent): MomentKind {
  if (ev.app === "Authenticator") return "auth";
  if (ev.app === "Passkey") return "passkey";
  return "alert";
}

/** A sign-in the learner started themselves: the one prompt where the
 * right answer is to approve. Number matching shows the number on the
 * screen they signed in on, so the laptop shows it. */
export function isOwnSignIn(ev: PhoneEvent): boolean {
  return momentKind(ev) === "auth" && ev.accept.includes("approve");
}

/** How many prompts arrive (prompt bombing sends several in a row). */
export function promptCount(ev: PhoneEvent): number {
  return momentKind(ev) === "auth" ? Math.max(1, ev.count ?? 1) : 0;
}

/** The moment plays partly on the laptop: a sign-in started there, or a
 * Teams message. The desktop behind the phone is then lit, not dimmed. */
export function isDeskMoment(ev: PhoneEvent): boolean {
  return isOwnSignIn(ev) || ev.message?.channel === "Teams";
}

/** Before 06:00 the phone is asleep on the bedside table until the
 * notification lights it up. */
export function startsAsleep(ev: PhoneEvent): boolean {
  const h = Number(ev.time.split(":")[0]);
  return Number.isFinite(h) && h < 6;
}

/** The manifest writes a sender as "Name, detail". The detail is a phone
 * number for an unknown WhatsApp sender, a team for a colleague. */
export function splitSender(from: string): { name: string; number?: string; detail?: string } {
  const at = from.lastIndexOf(", ");
  if (at < 0) return { name: from };
  const name = from.slice(0, at);
  const rest = from.slice(at + 2);
  return /^[+\d][\d ]{6,}$/.test(rest) ? { name, number: rest } : { name, detail: rest };
}

/** Invented addresses, like every address in the course: the firm's name
 * without its legal suffix, on the reserved .example domain. "Marlow
 * Fenwick LLP" gives marlowfenwick.example, as the inbox showpiece has it. */
export function firmDomain(firmName: string): string {
  const core = firmName
    .replace(/\b(LLP|LLC|Ltd|Limited|PLC|plc|Inc)\.?$/i, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return `${core || "firm"}.example`;
}

export function learnerAddress(learnerName: string, firmName: string): string {
  const first = learnerName.trim().split(/\s+/)[0]?.toLowerCase().replace(/[^a-z0-9.-]/g, "") || "you";
  return `${first}@${firmDomain(firmName)}`;
}

/** The team's shared login (the 13:30 moment) as an account address. */
export function sharedAddress(firmName: string): string {
  return `accounts@${firmDomain(firmName)}`;
}

/** What Authenticator shows for a request: Microsoft's "additional
 * context" (the app being signed in to, and where from). The manifest's
 * detail lines say whose account and which device and place; Authenticator
 * names the account, the app and the place. */
export type AuthContext = { account: string; app: string; location: string; map: boolean };

export function authContext(ev: PhoneEvent, learnerAddr: string, sharedAddr: string): AuthContext {
  const own = ev.lines[0] === "Your work account";
  const placeLine = ev.lines.find((l) => l.includes("·"));
  const place = placeLine ? placeLine.split("·")[1].trim() : "";
  const london = /london/i.test(place);
  /* the app: Outlook's mailbox for the learner's own sign-in at the desk,
   * the named service for a shared login, else a Windows sign-in, which is
   * what the manifest says the attacker used */
  const app = !own ? ev.lines[0].split(",")[0].trim() : isOwnSignIn(ev) ? "Office 365 Exchange Online" : "Windows Sign In";
  return {
    account: own ? learnerAddr : sharedAddr,
    app,
    location: london ? "London, England" : "Location unknown",
    map: london,
  };
}

/** One thing landing during a moment, in the order it lands. */
export type Arrival = { id: string; on: "phone" | "desk"; what: "whatsapp" | "teams" | "prompt" | "alert" };

export function arrivalsFor(ev: PhoneEvent, key: string): Arrival[] {
  const out: Arrival[] = [];
  if (ev.message) {
    const teams = ev.message.channel === "Teams";
    out.push({ id: `${key}-msg`, on: teams ? "desk" : "phone", what: teams ? "teams" : "whatsapp" });
  }
  const kind = momentKind(ev);
  if (kind === "auth") for (let i = 0; i < promptCount(ev); i++) out.push({ id: `${key}-p${i + 1}`, on: "phone", what: "prompt" });
  if (kind === "alert") out.push({ id: `${key}-alert`, on: "phone", what: "alert" });
  return out;
}

/** Milliseconds between arrivals: prompt bombing comes fast. */
export function arrivalGap(ev: PhoneEvent): number {
  return promptCount(ev) > 1 ? 1300 : 1700;
}

/** The live player's verdict line for a pick, word for word. */
export function verdictTitle(pp: PhonePractise, ev: PhoneEvent, pick: PhoneAction): { tone: "ok" | "crit"; title: string } {
  const label = (id: PhoneAction) => pp.actions.find((a) => a.id === id)?.label ?? id;
  if (!ev.accept.includes(pick)) return { tone: "crit", title: `Not quite. Best: ${label(ev.accept[0])}.` };
  if (pick === ev.accept[0]) return { tone: "ok", title: "Correct." };
  return { tone: "ok", title: `That works too. Best: ${label(ev.accept[0])}.` };
}

/** The answers the coach offers for a moment: every one of the
 * practice's actions (Approve, Deny, Report), whether or not the right
 * answer is to report, so the choice tests what the learner understood.
 * The phone's own controls still answer too. */
export function coachActions(pp: PhonePractise): PhoneAction[] {
  return pp.actions.map((a) => a.id);
}

export function isRight(ev: PhoneEvent, pick: PhoneAction | undefined): boolean {
  return !!pick && ev.accept.includes(pick);
}

/** The live player opens "Continue to Prove" once every moment has a pick
 * and the learner has moved on to the day's summary. */
export function allPicked(pp: PhonePractise, picks: Partial<Record<number, PhoneAction>>): boolean {
  return pp.events.every((_, i) => !!picks[i]);
}

/** A random two-digit number, as Microsoft's number matching shows. */
export function matchNumber(rand: () => number = Math.random): string {
  return String(10 + Math.floor(rand() * 90));
}
