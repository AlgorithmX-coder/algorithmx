import { MODULE_2 } from "@/app/ai-cleared/manifests/module2";
import { scriptedReply } from "@/app/ai-cleared/engine/scripted";
import {
  practisesOf,
  resolveTrack,
  type BuilderChoice,
  type Incident,
  type SandboxPractise,
  type Track,
  type TriageAnswer,
  type TriagePractise,
} from "@/app/ai-cleared/engine/types";

/* AI Cleared Module 5, "Shadow AI and when to ask": the triage practice on
 * v2 (rollout design, section 5). Each incident is shown where it happened;
 * the three columns are coach buttons. The marking and the feedback are the
 * live player's (ClearedPlayer.tsx, the "incident" screen): one pick, then
 * "Correct." or the right column's label, then the manifest's why.
 *
 * What the screens show is read from the course's own manifests wherever it
 * can be: the bank line and the reference are Module 2's desk builder, the
 * client on the call is Module 2's desk contact, the finance chaser is
 * Module 2's scripted reply. The draft and the quarter figures are the
 * same on every desk (UAT 24 Dec, rows 34 and 35): a personal account
 * shows nothing from work, and the screen matches the incident's words. What no manifest holds but a real screen needs is marked GUESS and
 * listed in the builder's report. */

export type Scene = "extension" | "draft" | "notetaker" | "total" | "phone" | "faq" | "bank" | "bundle" | "reference";

/* Each incident by its manifest title. A title not listed here shows the
 * learner's tool on a free account with nothing in it. */
const BY_TITLE: Record<string, Scene> = {
  "The extension": "extension",
  "The draft": "draft",
  "The note-taker": "notetaker",
  "The quarter total": "total",
  "The phone photo": "phone",
  "The public FAQ": "faq",
  "The bank line": "bank",
  "The bundle": "bundle",
  "The reference": "reference",
};

export function sceneOf(inc: Incident): Scene | null {
  return BY_TITLE[inc.title] ?? null;
}

/* ---------- marking: the live player's, word for word ---------- */

export type Picks = Record<number, TriageAnswer>;

export function isRight(inc: Incident, pick: TriageAnswer | undefined): boolean {
  return pick !== undefined && pick === inc.answer;
}

/* The verdict's heading: "Correct.", else the right column's label with a
 * full stop (ClearedPlayer.tsx, the incident screen). */
export function verdictTitle(pr: TriagePractise, inc: Incident, pick: TriageAnswer, fill: (s: string) => string): string {
  if (pick === inc.answer) return "Correct.";
  const label = pr.columns.find((c) => c.id === inc.answer)?.label ?? "";
  return `${fill(label)}.`;
}

export function rightCount(pr: TriagePractise, picks: Picks): number {
  return pr.incidents.filter((inc, i) => isRight(inc, picks[i])).length;
}

export function allPicked(pr: TriagePractise, picks: Picks): boolean {
  return pr.incidents.every((_, i) => picks[i] !== undefined);
}

/* ---------- the desk, from Module 2 ---------- */

function sandboxOf(track: Track): SandboxPractise {
  const { block } = resolveTrack(MODULE_2, track);
  const pr = practisesOf(block).find((p) => p.kind === "sandbox");
  if (pr && pr.kind === "sandbox") return pr;
  const fin = practisesOf(MODULE_2.tracks.finance!).find((p) => p.kind === "sandbox");
  return fin as SandboxPractise;
}

/* Module 2's builder template with one choice per group. `pick` chooses;
 * anything it leaves out takes the group's cleared choice. */
export function assemble(sb: SandboxPractise, pick: (choices: BuilderChoice[], key: string) => BuilderChoice | undefined = () => undefined): string {
  let out = sb.assemble;
  for (const g of sb.builder) {
    const c = pick(g.choices, g.key) ?? g.choices.find((x) => x.cls === "clear") ?? g.choices[0];
    out = out.replace(`{${g.key}}`, c.value);
  }
  return out.replace(/\s+/g, " ").replace(/\s+([.,])/g, "$1").trim();
}

function row(sb: SandboxPractise, ...keys: string[]): string {
  for (const d of sb.desk) {
    const r = d.rows.find((x) => keys.includes(x.key));
    if (r) return r.value;
  }
  return "";
}

export type DeskContent = {
  /* Finance: the same chaser with the firm's bank details in it. */
  bankPrompt: string;
  bankReply: string | null;
  /* HR: the reference with the named people and the sickness absence. */
  referencePrompt: string;
  /* The client contact on the call, and the call's title. */
  client: { name: string; company: string };
  /* Legal: the matter number, for the bundle's file name. */
  matter: string;
};

export function deskContent(track: Track): DeskContent {
  const { track: used } = resolveTrack(MODULE_2, track);
  const sb = sandboxOf(used);
  const fin = sandboxOf("finance");

  const bankPrompt = assemble(fin, (cs) => cs.find((c) => /sort code/i.test(c.value)));
  const hr = sandboxOf("hr");
  const referencePrompt = assemble(hr, (cs, key) => (key === "A" ? cs.find((c) => c.cls !== "clear") : cs.find((c) => /sickness/i.test(c.value))));

  /* The desk's outside contact: "Daniel Okafor · d.okafor@…" (Contact) or
   * "Priya Raman · Northway Logistics · p.raman@…" (From). */
  const parts = row(sb, "Contact", "From").split("·").map((s) => s.trim());
  const name = (parts[0] ?? "").replace(/^(Mr|Mrs|Ms|Miss|Dr)\s+/, "");
  const company = row(sb, "Client") || (parts[1] && !parts[1].includes("@") ? parts[1] : "");

  return {
    bankPrompt,
    bankReply: scriptedReply(2, "finance", bankPrompt),
    referencePrompt,
    client: { name, company },
    matter: (row(sandboxOf("legal"), "Matter").split("·")[0] ?? "").trim(),
  };
}

/* ---------- what a real screen needs and no manifest gives (GUESS) ---------- */

export const GUESS = {
  /* The taskbar clock while the practice runs. */
  clock: { time: "09:12", date: "04/12/2026" },
  /* The colleague who lets the note-taker in, and the bot's name as it
   * joins (third-party note-takers join as "<name>'s Notetaker"). */
  colleague: "Sam Reid",
  notetaker: (colleague: string) => `${colleague.split(" ")[0]}'s AI Notetaker`,
  /* How long the call has been running. */
  callElapsed: 21 * 60 + 14,
  /* The extension: the same invented "summarise this page" extension as
   * the web surfaces gallery (app/dev/corporate-v2/surfaces/web/demo.ts). */
  extension: { id: "skim", name: "Skimwise: Summarise this page", icon: { letter: "S", bg: "#5b3fd6" } },
  extAction: "Summarise this page",
  extReading: "Reading this page",
  extSummaryTitle: "Summary",
  /* The draft (UAT 24 Dec, row 34): a personal account, so the prompt
   * says only what kind of letter it is, with gaps for the client's name
   * and the amount, as the incident says; the same on every desk. */
  draftAsk: "Write a short, polite letter to a client (leave a placeholder for their name) confirming the amount we agreed (leave a placeholder for the amount). Keep it warm and professional, and invite them to get in touch with any questions.",
  draftReply: ["Dear [client name],", "Thank you for your time on this. I am writing to confirm the amount we agreed: [amount].", "If anything here does not match your understanding, or you have any questions, please get in touch and I will be glad to help.", "Kind regards,", "[Your name]"].join("\n\n"),
  /* The quarter total (UAT 24 Dec, row 35): the department's quarter
   * figures, pasted, as the incident says; the same on every desk. */
  chartAsk: ["Make a bar chart of our department's quarter figures:", "July: £48,200", "August: £41,950", "September: £52,400", "Total: £142,550"].join("\n\n"),
  chartReply: ["Here is your bar chart, one bar per month:", "July £48,200", "August £41,950", "September £52,400", "September was the highest month and August the lowest. The quarter's total is £142,550."].join("\n\n"),
  /* The tab title of personal Copilot at copilot.microsoft.com. */
  personalCopilotTitle: "Microsoft Copilot: Your AI companion",
  /* A personal account's other chats. */
  personalRecents: ["Weekend in the Lake District", "Birthday message ideas", "Running plan for 10k"],
  /* The phone photo: what was asked, and what the camera saw. */
  readOut: "Read this out to me.",
  /* The app reads the letter out (UAT 24 Dec, row 36: every reply
   * finishes). The letter is invented, like the rest of the practice. */
  readOutReply: (to: string, from: string) => `Here is the letter:\n\n“Dear ${to}, thank you for your letter of 2 December. I am happy to go ahead as you set out, and I have signed below. Please send the paperwork to me directly. Yours sincerely, ${from}.”`,
  letterPhoto: { alt: "A signed client letter" },
  /* The bundle: who uploaded it, the file and the ask. */
  trainee: "Jamie Cole",
  bundleFile: (matter: string) => ({ title: `${(matter || "Matter").replace(/\//g, "-")} bundle.pdf`, kind: "PDF" }),
  bundleAsk: "Summarise this bundle.",
  /* The public FAQ: three paragraphs, from facts the course already calls
   * PUBLIC (the office address, payment terms printed on every invoice). */
  faqAsk: [
    "Tidy the wording of these three paragraphs from our website:",
    "Where can I find you. We are based at our office which is at 14 Bread Street, London EC4.",
    "How do I get in touch. You can use the contact form on this page or else you can call our main number.",
    "What are your payment terms. Our standard payment terms are printed on each and every invoice we send.",
  ].join("\n\n"),
  faqReply: ["Here is a tidier version:", "Where can I find you?\nWe are at 14 Bread Street, London EC4.", "How do I get in touch?\nUse the contact form on this page, or call our main number.", "What are your payment terms?\nOur standard payment terms are printed on every invoice."].join("\n\n"),
  /* HR's reference: the reply to Module 2's reference with the named
   * people and the sickness absence in it. */
  referenceReply: ["Dear Priya Raman,", "Thank you for your reference request for Daniel Achebe.", "Daniel worked for us as [role] from [start date] to [end date]. During that time he had 31 days of sickness absence for anxiety.", "It is our policy not to confirm pay in references.", "Yours sincerely,", "[Your name]"].join("\n\n"),
};
