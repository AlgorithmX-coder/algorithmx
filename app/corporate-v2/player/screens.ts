import type { FirmView, LearnCard, LearnScreen, ModuleManifest, Phase, Practise, Tool } from "@/app/ai-cleared/engine/types";
import { TOOL_LABEL } from "@/app/ai-cleared/engine/types";
import { VENDORS } from "@/app/ai-cleared/content/vendors";
import { isReadingToggles } from "@/app/corporate-v2/modules/cyber-toggles/logic";

/* The v2 player's screen list. Same order as ClearedPlayer: every Learn
 * screen, then each practice, then every Prove item, then the result.
 * Two differences, both from the rollout design (section 4):
 *  - cards, reveal and tiles show all their items at once, at most four
 *    to a screen; a screen with more (or, for cards, with more words than
 *    one screen holds) is split into parts;
 *  - a practice is one screen here whatever its kind: the practice
 *    component runs its own steps inside it.
 * Each screen carries `legacy`, the index the same place has in the live
 * player's list, so the progress row records the same number. */

export const MAX_ITEMS = 4;

/* A date stored as YYYY-MM-DD, written the UK way: "16 December 2026"
 * (UAT 12-24 row 49). Anything else is returned as it is. */
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function ukDate(iso: string): string {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const month = m ? MONTHS[Number(m[2]) - 1] : undefined;
  return m && month ? `${Number(m[3])} ${month} ${m[1]}` : iso;
}

export type V2Screen =
  | { kind: "learn"; i: number; part: number; parts: number; phase: "learn"; legacy: number }
  | { kind: "practise"; p: number; phase: "practise"; legacy: number }
  | { kind: "prove"; i: number; phase: "prove"; legacy: number }
  | { kind: "result"; phase: "done"; legacy: number };

/* Learn screens about something visible in software: the left screen will
 * be that software at full size. Until those are built they render as a
 * named placeholder (learn/Placeholders.tsx). Cyber Awareness M7's and
 * M8's toggles are not about software: they are reading pages, each item
 * a switch, split like cards (isReadingToggles, learn/Learn.tsx). */
export type SoftwareLearn = "toggles" | "sources" | "injection" | "beforeAfter" | "compare" | "simCards";
export function softwareKind(L: LearnScreen): SoftwareLearn | null {
  if (isReadingToggles(L)) return null;
  if (L.kind === "toggles" || L.kind === "sources" || L.kind === "injection" || L.kind === "beforeAfter" || L.kind === "compare") return L.kind;
  if (L.kind === "cards" && (L.cards ?? []).some((c) => c.sim)) return "simCards";
  return null;
}

/* How many screens a list of n items takes: one up to four, otherwise
 * split evenly (five is three then two). */
export function partsFor(n: number): number {
  return n <= MAX_ITEMS ? 1 : Math.ceil(n / MAX_ITEMS);
}

/* The items of part `part` of `parts`, balanced, earlier parts larger. */
export function sliceFor<T>(items: T[], part: number, parts: number): T[] {
  const base = Math.floor(items.length / parts);
  const extra = items.length % parts;
  const start = part * base + Math.min(part, extra);
  const size = base + (part < extra ? 1 : 0);
  return items.slice(start, start + size);
}

/* True when the cards on one screen all share a colour (an untinted card
 * counts as the accent). player.css then alternates their washes so
 * neighbouring cards still read apart (owner 2026-12-10). */
export function sameTint(cards: Pick<LearnCard, "tint">[]): boolean {
  if (cards.length < 2) return false;
  const first = cards[0].tint ?? "accent";
  return cards.every((c) => (c.tint ?? "accent") === first);
}

/* The cards a cards screen shows. Copied from ClearedPlayer.tsx line 936
 * (cardsFor): the generic AI habit and the vendor matrix build their
 * cards at render time. */
export function cardsFor(L: Extract<LearnScreen, { kind: "cards" }>, firm: FirmView): LearnCard[] {
  if (L.cards) return L.cards;
  /* No company's tool lists (owner, 2026-12-09): the same rule for every
   * learner, and the account decides. Work data can go into the account
   * the company gave you; nothing from work goes into a personal one. */
  if (L.source === "firm.rules") {
    return [
      { title: "Your company's account", tint: "ok", tag: "Work data can go in", body: "An account or licence your company gave you is there for work data. Health records, pay, bank details and client secrets only if your company says so. Passwords never.", detail: "One account per company: a client's workspace is the client's, not yours." },
      { title: "A personal account", tint: "warn", tag: "Nothing from work", body: "Free or paid, nothing from work goes in, ever. Paying for it yourself does not change that.", detail: "Not sure which one you are in? Look for your company's name or a work label on the account. Still not sure: treat it as personal." },
      { title: "Not sure, or a slip?", tint: "I", tag: `Ask ${firm.contactName}`, body: `Ask before anything goes in, not after. If something slipped in, tell ${firm.contactName} the same day: what went in, which tool, and when.`, detail: "A quick question costs nothing. Early is containable, and nobody is blamed for reporting." },
    ];
  }
  if (L.source === "vendors.terms") {
    const tools: Tool[] = ["copilot", "chatgpt", "gemini", "claude"];
    return tools.map((tl) => {
      const facts = VENDORS.filter((v) => v.tool === tl);
      const ent = facts.find((v) => v.tier === "enterprise");
      const con = facts.find((v) => v.tier === "consumer-free");
      if (!facts.length) return { title: TOOL_LABEL[tl], tag: "Being verified", body: "The vendor's page is being checked. Ask your admin for the current terms until it is.", tint: "I" as const };
      const verified = facts.map((v) => v.verifiedOn).sort().reverse()[0];
      return {
        title: TOOL_LABEL[tl],
        tag: `Checked ${ukDate(verified)}`,
        tint: "I" as const,
        body: `${con ? `Consumer: ${con.trains}` : ""}${con && ent ? " " : ""}${ent ? `Enterprise: ${ent.trains}` : ""}`,
        rows: [...(con ? [{ label: "Consumer", text: con.trains }] : []), ...(ent ? [{ label: "Enterprise", text: ent.trains }] : [])],
        detail: `Look for: “${(ent ?? con)?.terms.find ?? ""}”`,
        link: { label: (ent ?? con)?.terms.title ?? "", href: (ent ?? con)?.terms.url ?? "" },
      };
    });
  }
  return [];
}

/* How many items a Learn screen splits on, or 0 when it does not split. */
export function itemCount(L: LearnScreen, firm: FirmView): number {
  if (softwareKind(L)) return 0;
  if (L.kind === "cards") return cardsFor(L, firm).length;
  if (L.kind === "reveal") return L.items.length;
  if (L.kind === "tiles") return L.tiles.length;
  if (L.kind === "toggles") return L.toggles.length;
  return 0;
}

/* Four long cards do not fit a 1366x768 screen with every detail open, so
 * a cards screen also splits when its words run past one screen's worth.
 * The weight is characters, with a line's worth for each source link;
 * BUDGET was measured on every Cyber Awareness cards screen at 1366x768
 * (the heaviest that fits weighs about 2,430, the lightest that does not
 * about 2,500). Still never more than four to a screen. */
export const CARD_BUDGET = 2450;
export function cardWeight(c: LearnCard): number {
  return 60 + c.title.length + c.body.length + (c.summary ? 10 + c.summary.length : 0) + (c.detail?.length ?? 0) + 110 * ((c.sources?.length ?? 0) + (c.link ? 1 : 0));
}
export function screenWeight(L: LearnScreen, firm: FirmView): number {
  if (L.kind !== "cards" || softwareKind(L)) return 0;
  return (L.lead?.length ?? 0) + cardsFor(L, firm).reduce((n, c) => n + cardWeight(c), 0);
}

/* How many screens one Learn screen becomes. A cards screen can ask for
 * at least `parts` screens, where the word budget alone lets it overflow
 * a laptop screen. */
export function partsOf(L: LearnScreen, firm: FirmView): number {
  const n = itemCount(L, firm);
  if (!n) return 1;
  const asked = L.kind === "cards" ? (L.parts ?? 0) : 0;
  return Math.min(n, Math.max(partsFor(n), Math.ceil(screenWeight(L, firm) / CARD_BUDGET), asked));
}

/* How many screens the live player gives one practice. Copied from the
 * screen builder in ClearedPlayer.tsx lines 544-580. */
export function legacyPractiseScreens(pr: Practise): number {
  switch (pr.kind) {
    case "sandbox": return 5;
    case "sort": return pr.items.length;
    case "situations": return pr.situations.length;
    /* v2 only: one screen per request, as a sort gives one per window. */
    case "reframe": return pr.requests.length;
    case "triage": return pr.incidents.length;
    case "inspect": return 3;
    case "approvals": return 1;
    case "loop": return 1 + pr.turns.length + (pr.playbook ? 1 : 0);
    default: return 1;
  }
}

export function buildScreens(manifest: ModuleManifest, practises: Practise[], proveCount: number, firm: FirmView): V2Screen[] {
  const out: V2Screen[] = [];
  let legacy = 0;
  manifest.learn.forEach((L, i) => {
    const parts = partsOf(L, firm);
    for (let part = 0; part < parts; part++) out.push({ kind: "learn", i, part, parts, phase: "learn", legacy });
    legacy++;
  });
  practises.forEach((pr, p) => {
    out.push({ kind: "practise", p, phase: "practise", legacy });
    legacy += legacyPractiseScreens(pr);
  });
  for (let i = 0; i < proveCount; i++) out.push({ kind: "prove", i, phase: "prove", legacy: legacy++ });
  out.push({ kind: "result", phase: "done", legacy });
  return out;
}

/* The first screen of a phase. A returning learner no longer starts here
 * but on the exact screen they left (resume.ts resumeIndex); a Prove retry
 * still does. */
export function startOf(screens: V2Screen[], phase: Phase): number {
  return Math.max(0, screens.findIndex((s) => s.phase === phase));
}

/* The manifests' headings still tell the learner to tap each card open
 * ("Three reports. Tap each one."). With every card open, that sentence is
 * wrong, so it is dropped; nothing is written in its place. */
export function withoutTapLine(heading: string): string {
  return heading.replace(/\s*\bTap (each|to)\b[^.]*\.\s*$/, "").trim();
}

/* The line under Practise in the live player's rail. Copied from
 * ClearedPlayer.tsx line 921 (practiseSub), wording unchanged. */
export function practiseSub(pr: Practise): string {
  if (pr.kind === "bins") return `${pr.requests.length} requests to sort`;
  if (pr.kind === "checkRun") return `${pr.steps.length} checks on one answer`;
  if (pr.kind === "taskRun") return "One job, start to finish";
  if (pr.kind === "weekRun") return `${pr.mails.length} emails, ${pr.meetings.length} briefs, ${pr.drafts.length} drafts`;
  if (pr.kind === "fileDesk") return `${pr.files.length} files to sort`;
  if (pr.kind === "helper") return "Build it, test it, share it";
  if (pr.kind === "schedule") return "Set it up, check the runs, pause it";
  if (pr.kind === "browse") return "Watch it, sign in, check it, pay yourself";
  if (pr.kind === "instruct") return "Save it, test it, keep it up to date";
  return pr.kind === "sandbox" ? "in the simulator" : pr.kind === "sort" ? "which tier is this" : pr.kind === "situations" ? "ten situations" : pr.kind === "reframe" ? `${["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"][pr.requests.length] ?? pr.requests.length} everyday requests` : pr.kind === "inspect" ? "a document to check" : pr.kind === "approvals" ? "a job to keep safe" : pr.kind === "triage" ? "six incidents" : pr.kind === "loop" ? `${pr.turns.length} send${pr.turns.length === 1 ? "" : "s"}, scored on the rubric` : pr.kind === "spot" ? "find the planted mistake" : pr.kind === "moments" ? "spot the moment" : pr.kind === "inbox" ? "triage the inbox" : pr.kind === "phone" ? "a day of sign-in prompts" : pr.kind === "scene" ? "spot the risk" : pr.kind === "outbox" ? "check the outbox" : pr.kind === "payments" ? "a week of payment requests" : pr.kind === "calls" ? (pr.calls.length === 1 ? "one incoming call" : "a week of incoming calls") : pr.kind === "reports" ? "a day of reports to write" : "check the sources";
}
