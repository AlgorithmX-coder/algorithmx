/* Cyber Awareness Module 5, "check the outbox": the marking and the small
 * translations from the manifest's words to what the apps show. Pure
 * functions, no React, so they are tested on their own (logic.test.ts).
 *
 * The marking and every coach sentence are the live player's
 * (app/ai-cleared/engine/ClearedPlayer.tsx), copied here unchanged with the
 * source line named, because that file is not edited and does not export
 * them. */

import type { OutboxItem, OutboxPart } from "@/app/ai-cleared/engine/types";

/* ClearedPlayer.tsx line 165: an outbox item, once dealt with. */
export type OutboxPick = { act: "send" } | { act: "fix"; part: string };
export type OutboxVerdict = "right" | "held" | "part" | "sent";

/* ClearedPlayer.tsx line 168 (outboxVerdict), unchanged: right, a fine
 * item held (no harm), the wrong part fixed, or a faulty item sent. */
export function outboxVerdict(item: OutboxItem, pick: OutboxPick): OutboxVerdict {
  const fault = item.fault ?? [];
  if (!fault.length) return pick.act === "send" ? "right" : "held";
  if (pick.act === "send") return "sent";
  return fault.includes(pick.part) ? "right" : "part";
}

export const partOf = (item: OutboxItem, id: string): OutboxPart | undefined => item.parts.find((p) => p.id === id);

/* ClearedPlayer.tsx lines 2147 to 2150, unchanged. `label` is the filled
 * part label. */
export const sendWord = (item: OutboxItem) => (item.kind === "share" ? "Share it" : "Send it");
export function pickLabel(item: OutboxItem, pk: OutboxPick, label: (id: string) => string): string {
  return pk.act === "send" ? (item.kind === "share" ? "Shared it" : "Sent it") : `Fixed: ${label(pk.part)}`;
}
export function bestLabel(item: OutboxItem, label: (id: string) => string): string {
  return item.fault?.length ? `Fix: ${label(item.fault[0])}` : sendWord(item);
}

/* ClearedPlayer.tsx line 2165 (headline), unchanged. */
export function headlineFor(item: OutboxItem, verdict: OutboxVerdict, label: (id: string) => string): string {
  const fault = item.fault ?? [];
  return verdict === "right"
    ? fault.length ? "Right: held and fixed." : "Right, good to go."
    : verdict === "held"
      ? "This one was fine to send. Checking cost nothing."
      : verdict === "part"
        ? `Not quite. The line to fix: ${label(fault[0])}. Fixed for you.`
        : `Stopped before it went. The line to fix: ${label(fault[0])}.`;
}

/* The coach's tone for each verdict (the shell's ok / warn / crit). */
export const TONE: Record<OutboxVerdict, "ok" | "warn" | "crit"> = { right: "ok", held: "warn", part: "warn", sent: "crit" };

/** An item's mark in the coach's list (the shell's cv2-list classes): a
 * tick once called right, a cross once called any other way (UAT 12-22: a
 * wrong call showed the same green tick), the ring while it is open. */
export function listMark(item: OutboxItem, pick: OutboxPick | undefined, open: boolean): "done" | "done miss" | "now" | "" {
  if (pick) return outboxVerdict(item, pick) === "right" ? "done" : "done miss";
  return open ? "now" : "";
}

/* ---------- reading the manifest's values ---------- */

/** "Sam Whitlock <sam.whitlock@harbourlets.example>" to its parts. */
export function parseAddress(v: string): { name?: string; address: string } | null {
  const m = v.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1] || undefined, address: m[2] };
  const a = v.trim();
  return /^[^\s@]+@[^\s@]+$/.test(a) ? { address: a } : null;
}

/** Every email address written in a sentence, in order. */
export function addressesIn(s: string): string[] {
  return s.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+[.][A-Za-z]{2,}/g) ?? [];
}

/** "40 clients: Ashdown Bakery, ..." to 40. */
export function countIn(v: string): number {
  const m = v.match(/^\s*(\d+)\s/);
  return m ? Number(m[1]) : 0;
}

/** The file name at the start of an attachment line: "Tate project costs.xlsx · tabs: ..." to "Tate project costs.xlsx". */
export function fileNameIn(v: string): string {
  const m = v.match(/^(.*?[.](?:xlsx|xls|csv|pdf|docx|doc|pptx))/i);
  return m ? m[1] : v.split(" · ")[0];
}

/** "tabs: Summary, Costs" anywhere in a line, to the tab names. */
export function tabsIn(v: string): string[] {
  const m = v.match(/tabs:\s*([^·]+?)(?:,\s*copied|$|·)/i);
  return m ? m[1].split(",").map((s) => s.trim()).filter(Boolean) : [];
}

/** "A third tab is hidden: Staff rates, with ..." to "Staff rates". */
export function hiddenTabIn(found: string): string | null {
  const m = found.match(/hidden:\s*([^,.]+)/i);
  return m ? m[1].trim() : null;
}

/** Names in a "Shared with" line: "Ana Ruiz, Tom Kerr and Lena Ward, all inside the firm". */
export function namesIn(v: string): string[] {
  return v
    .replace(/,\s*all inside the firm\s*$/i, "")
    .split(/,\s*|\s+and\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** The firm's mail domain, from its name: "Marlow Fenwick LLP" to "marlowfenwick.example". Matches the approved inbox's addresses. */
export function domainOf(firmName: string): string {
  const base = firmName
    .replace(/\b(LLP|LTD|LIMITED|PLC|LLC|INC)\b[.]?/gi, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
  return `${base || "firm"}.example`;
}

/** A colleague's address in the approved inbox's first.last form. */
export function addressFor(name: string, domain: string): string {
  return `${name.trim().toLowerCase().split(/\s+/).join(".")}@${domain}`;
}

/* ---------- dates ---------- */

const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

/** The next date after today that falls on the weekday named in a line ("Friday, the day after the meeting"). */
export function weekdayIn(v: string, now: Date): Date | null {
  const low = v.toLowerCase();
  const day = DAYS.findIndex((d) => low.includes(d));
  if (day < 0) return null;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() + ((day - d.getDay() + 7) % 7 || 7));
  return d;
}

/** "Friday, 11 December 2026", as SharePoint prints a date in English (United Kingdom). */
export function longDate(d: Date): string {
  return d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).replace(/^(\w+) /, "$1, ");
}

/* ---------- the share dialog ---------- */

export type ShareAudienceId = "anyone" | "organisation" | "only-added";

/** The manifest's "Who can open it" line, to the dialog's audience. */
export function audienceIn(v: string): ShareAudienceId {
  return /anyone/i.test(v) ? "anyone" : /people in|organisation/i.test(v) ? "organisation" : "only-added";
}

/** The manifest's "They can" line, to the dialog's role. */
export function roleIn(v: string): "view" | "no-download" | "edit" {
  return /no download/i.test(v) ? "no-download" : /edit/i.test(v) ? "edit" : "view";
}

type ShareLike = { people: { name: string; role: string }[]; link: { audience: string; role: string; expires: string | null } };

/** Which manifest line a change in the real dialog touched: who can open
 * the link ("access"), when access ends ("ends"), or what they can do
 * ("perm"). Null when nothing that matters changed. Audience wins when
 * Link settings changed several at once, since it is the first line. */
export function shareChange(before: ShareLike, after: ShareLike): "access" | "ends" | "perm" | null {
  if (before.link.audience !== after.link.audience) return "access";
  if ((before.link.expires ?? null) !== (after.link.expires ?? null)) return "ends";
  if (before.link.role !== after.link.role) return "perm";
  const roles = (s: ShareLike) => s.people.map((p) => `${p.name}:${p.role}`).join("|");
  if (roles(before) !== roles(after)) return "perm";
  return null;
}

/* ---------- the PDF ---------- */

/** The same page with the words under each black box really removed, as
 * a redaction tool leaves it: the boxes stay, nothing is under them. */
export function trulyRedacted(text: string): string {
  return text.replace(/\[\[([\s\S]*?)\]\]/g, (_, w: string) => `[[${" ".repeat(w.length)}]]`);
}

/** Does a line hold words under a drawn-on box? */
export const hasBoxes = (text?: string) => !!text && /\[\[[\s\S]+?\]\]/.test(text);
