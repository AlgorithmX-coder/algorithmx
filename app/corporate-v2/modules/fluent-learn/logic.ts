import type { AttachedDocument, LearnScreen, ModuleManifest, TextPart } from "@/app/ai-cleared/engine/types";
import { AGED_DEBTORS, MONTH_END_COMMENTARY, SUPPLIER_QUERY, SUPPLIER_STATEMENT } from "@/app/ai-fluent/desks/finance";
import { FLUENT_MODULE_1 } from "@/app/ai-fluent/manifests/module1";
import { FLUENT_MODULE_2 } from "@/app/ai-fluent/manifests/module2";
import { FLUENT_MODULE_3 } from "@/app/ai-fluent/manifests/module3";
import { FLUENT_MODULE_4 } from "@/app/ai-fluent/manifests/module4";
import { FLUENT_MODULE_5 } from "@/app/ai-fluent/manifests/module5";
import { FLUENT_MODULE_6 } from "@/app/ai-fluent/manifests/module6";
import { FLUENT_MODULE_7 } from "@/app/ai-fluent/manifests/module7";
import { FLUENT_MODULE_8 } from "@/app/ai-fluent/manifests/module8";
import type { ToolAttachment, ToolCitation } from "@/app/corporate-v2/tools/types";

/* AI Fluent's software Learn screens on the v2 player: the plain logic
 * behind beforeAfter, compare, toggles and sources, kept out of the
 * components so it can be tested. Every word put on a screen comes from
 * the Fluent manifests or the finance desk file; this file only picks the
 * pieces out and puts them together. */

type BeforeAfter = Extract<LearnScreen, { kind: "beforeAfter" }>;
type Compare = Extract<LearnScreen, { kind: "compare" }>;
type Toggles = Extract<LearnScreen, { kind: "toggles" }>;

export type Office = "word" | "excel" | "outlook";

const learnOf = <K extends LearnScreen["kind"]>(m: ModuleManifest, kind: K) => m.learn.filter((l): l is Extract<LearnScreen, { kind: K }> => l.kind === kind);

/* ---------------- the material ---------------- */

/** A desk document as a file sent to a chat tool, named as the tool shows a
 * sent file (title plus extension, the vendor's kind word). */
export function attachmentOf(doc: AttachedDocument): ToolAttachment {
  if (/spreadsheet/i.test(doc.kind)) return { title: `${doc.title}.xlsx`, kind: "Spreadsheet" };
  if (/word/i.test(doc.kind)) return { title: `${doc.title}.docx`, kind: "Document" };
  return { title: `${doc.title}.pdf`, kind: "PDF" };
}

/** An email is pasted into a chat tool (the manifest: "In a chat tool,
 * paste it or attach it"): the message itself, the first section. */
export const isEmail = (doc: AttachedDocument) => /^email/i.test(doc.kind);
export const emailText = (doc: AttachedDocument) => doc.sections[0]?.paragraphs.map((p) => p.text).join("\n\n") ?? "";

/* ---------------- beforeAfter ---------------- */

export type BaSetup = {
  /** What the prompts are about: attached in a chat tool, open in the
   * Office app. */
  material: AttachedDocument | null;
  /** Where the module happens. With Copilot the two prompts are sent in
   * that app's Copilot; with another tool the app is open on the taskbar
   * and the tool in Edge has the material. */
  office: Office | null;
};

const BA_SETUPS: { m: ModuleManifest; material: AttachedDocument; office: Office | null }[] = [
  { m: FLUENT_MODULE_1, material: AGED_DEBTORS, office: null },
  { m: FLUENT_MODULE_2, material: SUPPLIER_STATEMENT, office: null },
  { m: FLUENT_MODULE_4, material: MONTH_END_COMMENTARY, office: "word" },
  { m: FLUENT_MODULE_5, material: SUPPLIER_QUERY, office: "outlook" },
  { m: FLUENT_MODULE_6, material: AGED_DEBTORS, office: "excel" },
];

export function baSetup(screen: Pick<BeforeAfter, "before">): BaSetup {
  for (const s of BA_SETUPS) {
    if (learnOf(s.m, "beforeAfter").some((l) => l.before.prompt === screen.before.prompt)) return { material: s.material, office: s.office };
  }
  return { material: null, office: null };
}

/* ---------------- compare ---------------- */

export type CompareSide = {
  label: string;
  parts: TextPart[];
  /** What sits in the tool's composer on this side ("" for nothing). */
  composer: string;
};

const joined = (parts: TextPart[]) => parts.map((p) => p.text).join("");
const unquote = (s: string) => s.trim().replace(/^["“]/, "").replace(/["”]$/, "");

/** The two sides of a Fluent compare screen. A template (slots marked
 * "[...]") is a prompt on both sides, so each side's whole text is in the
 * composer. Otherwise the marked part on a side is the line the learner
 * types into the same chat, and the rest of the side is coach wording. */
export function compareSides(screen: Pick<Compare, "before" | "after">): { before: CompareSide; after: CompareSide } {
  const template = screen.after.parts.some((p) => p.mark === "placeholder" && /^\[.*\]$/.test(p.text.trim()));
  const side = (s: { label: string; parts: TextPart[] }): CompareSide => {
    const typed = s.parts.find((p) => p.mark === "placeholder");
    return { label: s.label, parts: s.parts, composer: template ? joined(s.parts) : typed ? unquote(typed.text) : "" };
  };
  return { before: side(screen.before), after: side(screen.after) };
}

/** True for AI Fluent's own compare screens (M3, M8). AI Cleared M2's
 * compare is a different screen and keeps its own route. */
export function isFluentCompare(screen: Pick<Compare, "before" | "after">): boolean {
  return [FLUENT_MODULE_3, FLUENT_MODULE_8].some((m) => learnOf(m, "compare").some((l) => l.before.label === screen.before.label && joined(l.after.parts) === joined(screen.after.parts)));
}

/* ---------------- toggles ---------------- */

/** One prompt element a switch adds. */
export type Element =
  /* put before the task, which then starts in lower case */
  | { at: "prefix"; text: string }
  /* a sentence after the task */
  | { at: "suffix"; text: string }
  /* pasted (chat tool) or present as the open thread (Outlook) */
  | { at: "thread"; text: string }
  /* a block after a blank line: the words, then the pasted example */
  | { at: "example"; text: string; example: string };

export type ToggleRecipe = {
  id: "fluent-m2" | "fluent-m5";
  /** The bare task, as the manifest's weak prompt has it. */
  base: string;
  /** Attached to the prompt whatever the switches say. */
  material: AttachedDocument | null;
  /** The thread switch's document (M5). */
  thread: AttachedDocument | null;
  office: Office | null;
  /** One element per switch, in the manifest's order. */
  elements: Element[];
};

const quoted = (s: string, i = 0) => (s.match(/"([^"]+)"/g) ?? [])[i]?.replace(/"/g, "") ?? "";
const sentence = (s: string) => {
  const t = s.trim();
  return t ? `${t[0].toUpperCase()}${t.slice(1)}${/[.?!]$/.test(t) ? "" : "."}` : "";
};
const lowerFirst = (s: string) => (s ? `${s[0].toLowerCase()}${s.slice(1)}` : s);

/** Module 2's three switches: the supplier statement task from the first
 * before and after, the reader from its improved prompt, the length and
 * "in this voice" quoted in the switches themselves, and the example is a
 * paragraph the accounts team wrote (the second before and after). */
function m2Recipe(): ToggleRecipe | null {
  const [ba1, ba2] = learnOf(FLUENT_MODULE_2, "beforeAfter");
  const tg = learnOf(FLUENT_MODULE_2, "toggles")[0];
  if (!ba1 || !ba2 || !tg) return null;
  const reader = ba1.after.prompt.split(": ")[0];
  const example = ba2.after.reply.split(/\n\n/).find((p) => /^Thanks for/.test(p)) ?? "";
  return {
    id: "fluent-m2",
    base: ba1.before.prompt,
    material: SUPPLIER_STATEMENT,
    thread: null,
    office: null,
    elements: [
      { at: "prefix", text: reader },
      { at: "suffix", text: sentence(quoted(tg.toggles[1].on)) },
      { at: "example", text: `${sentence(quoted(tg.toggles[2].on)).replace(/\.$/, ":")}`, example: example },
    ],
  };
}

/** Module 5's three switches: the bare "Reply to this email" from its
 * before and after, the thread (Penrose's chaser), and the voice and the
 * "do not" quoted in the switches themselves. */
function m5Recipe(): ToggleRecipe | null {
  const ba = learnOf(FLUENT_MODULE_5, "beforeAfter")[0];
  const tg = learnOf(FLUENT_MODULE_5, "toggles")[0];
  if (!ba || !tg) return null;
  return {
    id: "fluent-m5",
    base: ba.before.prompt,
    material: null,
    thread: SUPPLIER_QUERY,
    office: "outlook",
    elements: [
      { at: "thread", text: emailText(SUPPLIER_QUERY) },
      { at: "suffix", text: sentence(quoted(tg.toggles[1].on)) },
      { at: "suffix", text: sentence(quoted(tg.toggles[2].on)) },
    ],
  };
}

const RECIPES: { m: ModuleManifest; make: () => ToggleRecipe | null }[] = [
  { m: FLUENT_MODULE_2, make: m2Recipe },
  { m: FLUENT_MODULE_5, make: m5Recipe },
];

/** The recipe for a Fluent toggles screen, or null for any other (AI
 * Cleared's tool switches, Cyber Awareness's). */
export function toggleRecipe(screen: Pick<Toggles, "toggles">): ToggleRecipe | null {
  const labels = screen.toggles.map((g) => g.label).join("|");
  for (const r of RECIPES) {
    if (learnOf(r.m, "toggles").some((l) => l.toggles.map((g) => g.label).join("|") === labels)) return r.make();
  }
  return null;
}

/** The prompt with the switches as they are. `pasteThread`: a chat tool
 * has the thread only if it is pasted in; in Outlook it is the open reply,
 * so the prompt itself stays short. */
export function promptFor(r: ToggleRecipe, on: boolean[], opts: { pasteThread: boolean }): string {
  let head = r.base;
  const tail: string[] = [];
  const blocks: string[] = [];
  r.elements.forEach((e, i) => {
    if (!on[i]) return;
    if (e.at === "prefix") head = `${e.text}: ${lowerFirst(head)}`;
    else if (e.at === "suffix") tail.push(e.text);
    else if (e.at === "example") blocks.push(`${e.text}\n"${e.example}"`);
    else if (e.at === "thread" && opts.pasteThread) blocks.push(e.text);
  });
  const first = tail.length ? [sentence(head), ...tail].join(" ") : head;
  return [first, ...blocks].join("\n\n");
}

/** Whether the thread switch is on (M5), for the Outlook view. */
export function threadOn(r: ToggleRecipe, on: boolean[]): boolean {
  const i = r.elements.findIndex((e) => e.at === "thread");
  return i >= 0 && !!on[i];
}

/* ---------------- sources ---------------- */

type SourceRow = { label: string; real: boolean; note: string };

/** Where Fluent M7's four sources point. The manifest gives only each
 * source's label and whether it is real; the addresses and page titles are
 * copied from the tool gallery's "Citations" state (tools/Gallery.tsx,
 * M7_CITES), so the two match. The invented handbook borrows a real
 * publisher, so its address is on that publisher's site and the site
 * answers "Page not found". */
const M7_CITES: { match: RegExp; c: Omit<ToolCitation, "n"> }[] = [
  { match: /^Late Payment of Commercial Debts/, c: { title: "Late Payment of Commercial Debts (Interest) Act 1998", site: "legislation.gov.uk", url: "https://www.legislation.gov.uk/ukpga/1998/20/contents" } },
  { match: /^GOV\.UK/, c: { title: "Late commercial payments: charging interest and debt recovery", site: "gov.uk", url: "https://www.gov.uk/late-commercial-payments-interest-debt-recovery" } },
  { match: /^Bank of England/, c: { title: "Bank Rate", site: "bankofengland.co.uk", url: "https://www.bankofengland.co.uk/monetary-policy/the-interest-rate-bank-rate" } },
  { match: /^Federation of Small Businesses/, c: { title: "Late Payment Interest Calculator Handbook 2026", site: "fsb.org.uk", url: "https://www.fsb.org.uk/resources/late-payment-interest-calculator-handbook-2026", missing: "missing" } },
];

/** The opened pages' text, from the gallery (M7_BODY), by the same match.
 * legislation.gov.uk and GOV.UK text is Crown copyright under the Open
 * Government Licence; the Bank of England line is the Bank's own. */
const M7_BODIES: { match: RegExp; body: string[]; date?: string }[] = [
  { match: /^Late Payment of Commercial Debts/, body: ["An Act to make provision with respect to interest on the late payment of certain debts arising under commercial contracts for the supply of goods or services; and for connected purposes."] },
  { match: /^GOV\.UK/, body: ["You can claim interest and debt recovery costs if another business is late paying for goods or services.", "If you agree a payment date, it must usually be within 30 days for public authorities or 60 days for business transactions."], date: "6 April 2026" },
  { match: /^Bank of England/, body: ["Bank Rate is the single most important interest rate in the UK. In the news, it is sometimes called the Bank of England base rate or even just the interest rate."] },
];

/** The reply's citations, numbered as the reply numbers its sources. A
 * source with no known address still gets a citation: a real one opens a
 * plain page, an invented one a site that cannot be reached. */
export function sourceCitations(sources: SourceRow[]): ToolCitation[] {
  return sources.map((s, i) => {
    const hit = M7_CITES.find((x) => x.match.test(s.label));
    const c = hit?.c ?? { title: s.label, site: "example.org", url: "https://example.org/" };
    return { n: i + 1, ...c, invented: !s.real || undefined, missing: s.real ? undefined : c.missing ?? "no-site" };
  });
}

export function sourceBody(label: string): { body: string[]; date?: string } {
  const hit = M7_BODIES.find((x) => x.match.test(label));
  return hit ? { body: hit.body, date: hit.date } : { body: [] };
}

/** The reply's citation markers. Fluent M7 writes them as [1]; a reply
 * that writes none leaves the tool's default. */
export function markersOf(reply: string): "brackets" | "parens" {
  return /\(\d\)/.test(reply) && !/\[\d\]/.test(reply) ? "parens" : "brackets";
}

/** Fluent M7's sources screen (for the tests and the router). */
export const FLUENT_SOURCES = learnOf(FLUENT_MODULE_7, "sources")[0] ?? null;
