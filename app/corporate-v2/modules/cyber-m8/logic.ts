import type { ReportChoice, ReportIncident, ReportsPractise } from "@/app/ai-cleared/engine/types";

/* Cyber Awareness Module 8, "Report It": the marking and the bookkeeping
 * of the reports practice, with no React in it so it can be tested. The
 * marking is the live player's, copied word for word
 * (app/ai-cleared/engine/ClearedPlayer.tsx, lines 191-209 and 2673-2710). */

/* A report as the learner builds it, one incident at a time. Copied from
 * ClearedPlayer.tsx line 192 (ReportDraft), plus what the v2 screen needs:
 * `placed` (the call was answered, so the report can be spoken). */
export interface ReportDraft {
  route?: number;
  details: number[];
  checked?: boolean;
  meanwhile?: number;
  sent?: boolean;
  placed?: boolean;
}
export const EMPTY_REPORT: ReportDraft = { details: [] };

export type ReportGrade = "right" | "safe" | "wrong";

/* ClearedPlayer.tsx line 203: right (the best route and the best move
 * meanwhile, every useful detail and none of the noise), safe (nothing
 * wrong, but a gap), or wrong (a route, a move or a detail that does harm:
 * a password in the report is wrong, never "safe", UAT 12-22). */
export function reportVerdict(inc: ReportIncident, d: ReportDraft): ReportGrade {
  const route = d.route === undefined ? undefined : inc.route[d.route];
  const mean = d.meanwhile === undefined ? undefined : inc.meanwhile[d.meanwhile];
  if (!route || !mean || route.grade === "wrong" || mean.grade === "wrong") return "wrong";
  if (d.details.some((i) => inc.details[i]?.harmful)) return "wrong";
  const exact = inc.details.every((x, i) => x.useful === d.details.includes(i));
  return route.grade === "best" && mean.grade === "best" && exact ? "right" : "safe";
}

/** An incident's mark in the coach's day list (the shell's cv2-list
 * classes), as Module 5's outbox list has it: a tick once reported right, a
 * cross once sent any other way (UAT 12-24: a wrong report showed the same
 * green tick), the ring on the open one. */
export function dayMark(inc: ReportIncident, d: ReportDraft | undefined, open: boolean): "done" | "done miss" | "now" | "" {
  if (d?.sent) return reportVerdict(inc, d) === "right" ? "done" : "done miss";
  return open ? "now" : "";
}

/* ClearedPlayer.tsx line 2673. */
export const STAMP: Record<ReportGrade, string> = { right: "Reported right", safe: "Reported, with gaps", wrong: "Not quite" };

export const bestOf = (list: ReportChoice[]) => list.find((o) => o.grade === "best");

/* ClearedPlayer.tsx line 2683: the headline over a step 1 or step 3 pick. */
export function headline(o: ReportChoice, list: ReportChoice[], t: (s: string) => string = (s) => s): string {
  return o.grade === "best" ? "Correct." : `${o.grade === "ok" ? "Safe, but not the strongest move." : "Not quite."} Best: ${t(bestOf(list)?.label ?? "")}.`;
}

/* ClearedPlayer.tsx line 2709. */
export const CHIP_STATE = { right: "Useful, included", missed: "Useful, missed", wrong: "Does not belong", left: "Rightly left out" } as const;
export type ChipState = keyof typeof CHIP_STATE;
export function chipState(inc: ReportIncident, d: ReportDraft, di: number): ChipState {
  return inc.details[di].useful ? (d.details.includes(di) ? "right" : "missed") : d.details.includes(di) ? "wrong" : "left";
}

/* ClearedPlayer.tsx lines 2684-2686 and 2807-2808: the line under "Check
 * my details". */
export function detailsCheck(inc: ReportIncident, d: ReportDraft): { tone: "best" | "ok" | "wrong"; title: string; body: string } {
  const usefulCount = inc.details.filter((x) => x.useful).length;
  const gotUseful = d.details.filter((i) => inc.details[i].useful).length;
  const noise = d.details.filter((i) => !inc.details[i].useful).length;
  const all = gotUseful === usefulCount && !noise;
  return {
    tone: all ? "best" : noise ? "wrong" : "ok",
    title: all ? "Correct." : "Not quite.",
    body: `You included ${gotUseful} of the ${usefulCount} useful details${noise ? `, and ${noise === 1 ? "one that does" : `${noise} that do`} not belong` : ", and none of the noise"}.`,
  };
}

/* ClearedPlayer.tsx lines 2665-2668 and 2734: the day's result. */
export const HABIT = "The habit under every one: tell {{firm.contact}} straight away, through a channel you trust, say what happened and when, and leave the fixing to the people who can. Nobody is blamed for reporting; the harm comes from the hours nobody knew.";
export function dayScore(rp: ReportsPractise, drafts: Record<number, ReportDraft>) {
  const verdicts = rp.incidents.map((x, i) => (drafts[i]?.sent ? reportVerdict(x, drafts[i]) : null));
  return {
    verdicts,
    sent: verdicts.filter((v) => v !== null).length,
    right: verdicts.filter((v) => v === "right").length,
    safe: verdicts.filter((v) => v === "safe").length,
    wrong: verdicts.filter((v) => v === "wrong").length,
    total: rp.incidents.length,
  };
}
/* "3 of 4 reported right, and 1 not quite right." A report with a mistake
 * is never counted as safe (UAT 12-22). */
export function dayLine(s: { right: number; safe: number; wrong?: number; total: number }): string {
  const rest = [s.safe ? `${s.safe} safely but with a gap` : "", s.wrong ? `${s.wrong} not quite right` : ""].filter(Boolean);
  const tail = rest.length === 2 ? `, ${rest[0]}, and ${rest[1]}` : rest.length ? `, and ${rest[0]}` : "";
  return `${s.right} of ${s.total} reported right${tail}.`;
}

/* The day's log: what fell short on one report, step by step, so a report
 * that took the best route but missed elsewhere says where (UAT 12-22).
 * The route's "Best" line is the screen's own; these are the rest: each
 * detail that does not belong or was missed (in step 2's words), and the
 * move while you waited if it was not the best. */
export function gapsOf(inc: ReportIncident, d: ReportDraft, t: (s: string) => string = (s) => s): { k: string; text: string }[] {
  const out: { k: string; text: string }[] = [];
  inc.details.forEach((x, i) => {
    const st = chipState(inc, d, i);
    if (st === "wrong" || st === "missed") out.push({ k: CHIP_STATE[st], text: t(x.text) });
  });
  const mean = d.meanwhile === undefined ? undefined : inc.meanwhile[d.meanwhile];
  if (mean && mean.grade !== "best") out.push({ k: "While you waited", text: `${t(mean.label)}. Best: ${t(bestOf(inc.meanwhile)?.label ?? "")}.` });
  return out;
}

/* ---------- the real channel ---------- */

/* How a report reaches {{firm.contact}} on the screen: a call on the iPhone,
 * a Teams chat, or an Outlook email. */
export type Channel = "call" | "teams" | "email";

/* The channel a route uses, read from the manifest's own words. The best
 * route takes the model report's ("by phone", "in person", "on Teams"); a
 * safe route takes its own when it names one this screen has ("Email
 * {{firm.contact}} from your mailbox"). A route with no channel here (keep
 * quiet, reply to the attacker, tell a manager tonight, email from the
 * phone) has none: the report then goes the best way, after the verdict. */
export function channelOfRoute(inc: ReportIncident, ri: number): Channel | null {
  const r = inc.route[ri];
  if (!r) return null;
  if (r.grade === "best") return channelOfVia(inc.model.via);
  if (r.grade === "ok" && /^Email \{\{firm\.contact\}\}/.test(r.label)) return "email";
  return null;
}
export function channelOfVia(via: string): Channel {
  if (/on Teams/i.test(via)) return "teams";
  if (/email/i.test(via)) return "email";
  return "call";
}
/* The channel the report is actually made on, once step 1 is answered. */
export function channelFor(inc: ReportIncident, d: ReportDraft): Channel | null {
  if (d.route === undefined) return null;
  return channelOfRoute(inc, d.route) ?? channelOfVia(inc.model.via);
}

/* The minute the learner reports, as the timeline's first line has it
 * ("09:41 You ring..."): the clock on the screen once the report is made. */
export function reportTime(inc: ReportIncident): string {
  return inc.after[0]?.time ?? inc.time.replace(/^\w+ /, "");
}
/* What happens next, by the clock, as the learner reported it (UAT
 * 12-22): the first line says how the report was made. It is the
 * manifest's own line when the report went the model's way; otherwise it
 * names the channel actually used ("You email ..." after the email route,
 * "You ring ..." after ringing from the iPhone instead of Teams). */
const REPORTED: Record<Channel, string> = {
  call: "You ring {{firm.contact}}.",
  email: "You email {{firm.contact}}.",
  teams: "You message {{firm.contact}} on Teams.",
};
export function afterOf(inc: ReportIncident, channel: Channel | null): ReportIncident["after"] {
  if (!channel || !inc.after.length || channel === channelOfVia(inc.model.via)) return inc.after;
  return [{ ...inc.after[0], text: REPORTED[channel] }, ...inc.after.slice(1)];
}
/* "Thu 09:40" -> "09:40". */
export function clockOf(time: string): string {
  return time.replace(/^\D+/, "");
}

/* The index of the route that rings the caller back (Module 8, incident 3),
 * so tapping the number in Recents is the same choice as the coach's button. */
export function ringBackRoute(inc: ReportIncident): number {
  return inc.route.findIndex((r) => /^Ring the number back/.test(r.label));
}

/* The route that ringing {{firm.contact}} from the iPhone stands for, when
 * the learner rings before choosing in the coach: the best route if it is
 * a call or offers one ("A quick call, or a message on Teams"), else the
 * route that says "Ring {{firm.contact}}". -1 when no route is a call. */
export function callRoute(inc: ReportIncident): number {
  const bi = inc.route.findIndex((r) => r.grade === "best");
  const best = inc.route[bi];
  if (best && (channelOfVia(inc.model.via) === "call" || /\bcall\b/i.test(best.desc ?? ""))) return bi;
  return inc.route.findIndex((r) => /^Ring \{\{firm\.contact\}\}/.test(r.label));
}

/* Where each step of one report stands. */
export type Stage = "route" | "dial" | "details" | "meanwhile" | "send" | "sent";
export function stageOf(d: ReportDraft, channel: Channel | null): Stage {
  if (d.route === undefined) return "route";
  if (d.sent) return "sent";
  if (channel === "call" && !d.placed) return "dial";
  if (!d.checked) return "details";
  if (d.meanwhile === undefined) return "meanwhile";
  return "send";
}

/* The lines written into the message: in the order the manifest lists
 * them for an email or a chat, in the order they were said on a call. */
export function linesOf(inc: ReportIncident, d: ReportDraft, channel: Channel | null, t: (s: string) => string = (s) => s): string[] {
  const order = channel === "call" ? d.details : [...d.details].sort((a, b) => a - b);
  return order.map((i) => t(inc.details[i].text));
}

/* ---------- the firm's addresses ---------- */

/* Every address in the course is invented and ends in .example. The firm's
 * domain is its name without the legal ending: Marlow Fenwick LLP ->
 * marlowfenwick.example, as the approved inbox has it. */
export function firmDomain(name: string): string {
  const core = name
    .toLowerCase()
    .replace(/\b(llp|ltd|limited|plc|llc|inc)\b\.?/g, "")
    .replace(/[^a-z0-9]/g, "");
  return `${core || "firm"}.example`;
}
/* first.last@domain for a person in the firm; first@domain for a one-word name. */
export function addressOf(name: string, domain: string): string {
  const w = name.toLowerCase().replace(/[^a-z ]/g, " ").split(/\s+/).filter(Boolean);
  return `${w.join(".") || "contact"}@${domain}`;
}
