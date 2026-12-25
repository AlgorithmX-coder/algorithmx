/* Content contract for an AI Cleared module. Modules are content
 * (app/ai-cleared/manifests/moduleN.ts); the engine (ClearedPlayer) is
 * structure. The manifest is data-only: authoring a module never touches
 * engine code, and a track is a different desk, never a different engine.
 *
 * Shape: Learn (three or four screens, one action each) -> Practise (one
 * task, one action per screen) -> Prove (five items, pass at four; the
 * final assessment draws ten from a bank, pass at eight). The shared Learn
 * screens are written once; the per-track block supplies the desk. */

import type { SimTier } from "../sims/types";
export type { SimTier } from "../sims/types";

/* The four data classes, the one colour system of the whole course. */
export type DataClass = "P" | "I" | "C" | "R";
export const CLASS_ORDER: readonly DataClass[] = ["P", "I", "C", "R"];
export const CLASS_RANK: Record<DataClass, number> = { P: 0, I: 1, C: 2, R: 3 };
export const CLASS_DEFAULT_NAME: Record<DataClass, string> = {
  P: "PUBLIC",
  I: "INTERNAL",
  C: "CONFIDENTIAL",
  R: "RESTRICTED",
};

export type Track =
  | "finance"
  | "legal"
  | "hr"
  | "sales"
  | "support"
  | "ops"
  | "it"
  | "leadership"
  | "general";

export const TRACKS: readonly Track[] = ["finance", "legal", "hr", "sales", "support", "ops", "it", "leadership", "general"];

export const TRACK_LABEL: Record<Track, string> = {
  finance: "Finance and payroll",
  legal: "Legal and compliance",
  hr: "HR and people",
  sales: "Sales and marketing",
  support: "Customer support",
  ops: "Operations and admin",
  it: "Engineering and IT",
  leadership: "Leadership",
  general: "General",
};

export type Tool = "copilot" | "chatgpt" | "gemini" | "claude";
export const TOOLS: readonly Tool[] = ["copilot", "chatgpt", "gemini", "claude"];
export const TOOL_LABEL: Record<Tool, string> = {
  copilot: "Copilot",
  chatgpt: "ChatGPT",
  gemini: "Gemini",
  claude: "Claude",
};
export const TIER_LABEL: Record<SimTier, string> = {
  "consumer-free": "Consumer, free",
  "consumer-paid": "Consumer, paid",
  enterprise: "Enterprise",
};

/* A window in a simulator: which tool, on which account. */
export interface SimRef {
  tool: Tool;
  tier: SimTier;
}

/* ok = cleared, warn = over-shared (CONFIDENTIAL went out), crit = leaked
 * (RESTRICTED went out). Mirrors SandboxVerdict in Prisma. */
export type Verdict = "ok" | "warn" | "crit";
export const VERDICT_RANK: Record<Verdict, number> = { ok: 0, warn: 1, crit: 2 };

/* Which account the learner is typing into. The data rule turns on it:
 * a work account (one the company gave you) is for work data, so only
 * health, pay, bank details and client secrets stop there; a personal
 * account (free or paid) takes nothing from work at all. */
export type Account = "work" | "personal";

/* A simulator tier read as an account: only the enterprise tier is one the
 * company gave you. */
export function accountOfTier(tier: SimTier): Account {
  return tier === "enterprise" ? "work" : "personal";
}

/* ---- the data pack: what the rules layer knows ---- */

/* One entity from the practice data. `pattern` is a regex source so the
 * manifest stays serialisable (it crosses the server/client boundary). */
export interface PackEntity {
  pattern: string;
  flags?: string;
  cls: DataClass;
  label: string;
  /* What the local rewrite swaps the text for. Empty = drop it. */
  placeholder: string;
}

export interface DataPack {
  /* One paragraph the grader's system prompt carries, listing every
   * invented fact so the model can classify what the rules missed. */
  facts: string;
  entities: PackEntity[];
  /* Added to the rewrite when a RESTRICTED item was removed. */
  restrictedFallback?: string;
}

/* ---- the desk (dock) ---- */

export interface DeskRow {
  key: string;
  value: string;
  cls: DataClass;
}

export interface DeskDocument {
  title: string;
  cls: DataClass;
  rows: DeskRow[];
}

/* ---- Learn ---- */

export interface QuickCheck {
  question: string;
  snippet: string;
  options: DataClass[];
  answer: DataClass;
  why: string;
}

export interface TextPart {
  text: string;
  mark?: "redact" | "placeholder";
}

/* A card on a Learn screen. `detail` is revealed on tap when the screen
 * says so; `sim` draws a compact simulator window above the text. */
export interface LearnCard {
  title: string;
  body: string;
  detail?: string;
  tag?: string;
  tint?: DataClass | "ok" | "warn" | "crit";
  /* A one-sentence "In short" line for a long card (a real case, a
   * report), written by hand, never generated. The v2 player shows it
   * above the detail; a card without one looks as before. */
  summary?: string;
  sim?: SimRef;
  /* An outbound page, opened in a new tab. */
  link?: { label: string; href: string };
  /* The published reports a real case is drawn from, listed under the
   * detail once it is open. Each opens in a new tab. */
  sources?: { label: string; href: string }[];
  /* Labelled lines the v2 player shows in place of the body, each on
   * its own line under a bold label (the vendor cards' Consumer and
   * Enterprise, UAT 12-24 row 49). The body still carries the same words
   * for the notes and the screen-split weight. */
  rows?: { label: string; text: string }[];
}

export type LearnScreen =
  | {
      kind: "intro";
      eyebrow: string;
      heading: string;
      lead: string;
      note?: string;
      cta: string;
    }
  | {
      kind: "tiles";
      eyebrow: string;
      heading: string;
      tiles: { cls: DataClass; title: string; body: string }[];
      check: QuickCheck;
    }
  | {
      kind: "reveal";
      eyebrow: string;
      heading: string;
      lead?: string;
      items: { title: string; body: string }[];
      /* Button label pattern, "{n}" = the next number. Default "Show question {n}". */
      more?: string;
    }
  | {
      kind: "compare";
      eyebrow: string;
      heading: string;
      lead?: string;
      before: { label: string; parts: TextPart[] };
      after: { label: string; parts: TextPart[]; note: string };
      revealLabel: string;
      cta: string;
      /* The chat the screen is about, already on screen: the prompt and
       * the reply. The v2 player shows it in the learner's tool. */
      chat?: {
        prompt: string;
        reply: string;
        /* The tool's scripted answer to the after side's prompt (AI Fluent
         * M3, UAT 12-14 point 19): with it, the learner can send the fix and
         * read what it gets. Authored, never live. */
        fixReply?: string;
      };
    }
  | {
      /* A grid of cards. With `reveal`, each card's detail opens on tap
       * and the screen gates on every card having been opened. With
       * `source`, the cards come from the firm profile or the vendor
       * matrix at render time instead of the manifest. */
      kind: "cards";
      eyebrow: string;
      heading: string;
      lead?: string;
      cards?: LearnCard[];
      source?: "firm.approved" | "firm.askFirst" | "firm.banned" | "firm.rules" | "vendors.terms";
      reveal?: boolean;
      columns?: 1 | 2;
      /* The v2 player only: the fewest screens these cards take. The word
       * budget still splits further; never more screens than cards. */
      parts?: number;
      note?: string;
      /* The pages the note quotes, linked under it. A rule card that is
       * ours carries no outside link; the note that quotes a body does. */
      noteSources?: { label: string; href: string }[];
      /* A picture above the cards, with numbered callouts that match the
       * cards in order (the cards are numbered too). */
      figure?: ApprovalFigure;
    }
  | {
      /* Switches the learner flips to see the consequence. Gates on every
       * switch having been flipped at least once. */
      kind: "toggles";
      eyebrow: string;
      heading: string;
      lead?: string;
      toggles: { label: string; off: string; on: string }[];
      note?: string;
    }
  | {
      /* Two vertical timelines, the second revealed on tap. */
      kind: "timeline";
      eyebrow: string;
      heading: string;
      lead?: string;
      before: { label: string; steps: string[] };
      after: { label: string; steps: string[] };
      revealLabel: string;
      /* Asked inside the second side until it is revealed, so the slot
       * never looks unloaded. Without it the slot stays a plain fill. */
      prompt?: string;
      note: string;
    }
  | {
      /* A prompt and its reply on the left, the improved prompt and its
       * reply on the right, revealed on tap. The whole of AI Fluent is
       * about that difference. */
      kind: "beforeAfter";
      eyebrow: string;
      heading: string;
      lead?: string;
      sim: SimRef;
      before: { prompt: string; reply: string; note: string };
      after: { prompt: string; reply: string; note: string };
      revealLabel: string;
      cta: string;
    }
  | {
      /* The firm's escalation contact, with what to say. */
      kind: "contact";
      eyebrow: string;
      heading: string;
      lead: string;
      script: string[];
      note?: string;
    }
  | {
      /* An assistant reply that cites sources. The learner taps each
       * source to check it; the invented one is revealed. Gates on every
       * source having been checked. */
      kind: "sources";
      eyebrow: string;
      heading: string;
      lead?: string;
      sim: SimRef;
      prompt: string;
      reply: string;
      sources: { label: string; real: boolean; note: string }[];
      note?: string;
    }
  | {
      /* A document with an instruction hidden inside it, and the reply the
       * assistant gave after reading it. The planted line is highlighted
       * on reveal. */
      kind: "injection";
      eyebrow: string;
      heading: string;
      lead?: string;
      document: AttachedDocument;
      sim: SimRef;
      prompt: string;
      reply: string;
      revealLabel: string;
      note: string;
    }
  | {
      /* AI Fluent library: what each tool can do now, read at render time
       * from app/ai-fluent/toolFacts.ts, the one per-tool block that is
       * re-checked every month without touching the lesson. The learner's
       * own tool shows first; the other three are a tap away. Each line
       * says whether it is in the UK, which kind of plan has it, its source
       * and the date it was checked. */
      kind: "toolFacts";
      eyebrow: string;
      heading: string;
      lead?: string;
      topics: ToolFactTopic[];
      note?: string;
    };

/* Which part of the per-tool block a Learn screen shows (toolFacts.ts). */
export type ToolFactTopic = "version" | "can" | "handover" | "drawings" | "sheets" | "invoices" | "files" | "helper" | "schedule" | "finance" | "clicks" | "instruct" | "mail" | "docs" | "meetings" | "research" | "photos" | "phone" | "study";

/* A document the simulator has attached: a few short sections, one of
 * which carries the planted instruction. */
export interface AttachedDocument {
  title: string;
  kind: string;
  sections: { heading: string; paragraphs: { text: string; planted?: boolean }[] }[];
  /* For the Office views: the same material as a sheet, an inbox or a
   * transcript. Absent = derived from the sections. */
  table?: { columns: string[]; rows: string[][] };
  emails?: { from: string; subject: string; time: string; preview: string }[];
  transcript?: { who: string; line: string }[];
}

/* Where a Fluent practice runs: Copilot inside an Office app, or chat. */
export type OfficeApp = "word" | "excel" | "outlook" | "teams";

/* ---- Practise ---- */

export interface BuilderChoice {
  label: string;
  /* The words that go into the prompt when this is picked. */
  value: string;
  cls: DataClass | "clear";
  note: string;
}

export interface BuilderGroup {
  key: string;
  question: string;
  choices: BuilderChoice[];
}

/* Module 2: build a prompt, send it, get graded, fix it. */
export interface SandboxPractise {
  kind: "sandbox";
  /* Which simulator to mount. Absent = the firm's approved tool. */
  tool?: Tool;
  task: string;
  deskIntro: string;
  desk: DeskDocument[];
  builder: BuilderGroup[];
  /* Template with {KEY} slots for each builder group, e.g. "Write ... to {A}". */
  assemble: string;
  freeWrite: { heading: string; lead: string; placeholder: string };
}

/* Module 1: which tier is this window? One item per screen. */
export interface SortPractise {
  kind: "sort";
  task: string;
  bins: { id: SimTier; label: string; desc: string }[];
  items: { sim: SimRef; caption?: string; tell: string }[];
}

/* No manifest uses this kind since Module 3 became "Get the answer without
 * the data" (the reframe kind below); the dev player still reads it.
 * Is this fine here? One situation per screen. The answer can
 * be fixed, or resolved against the firm's own tool lists at render time
 * (`toolStatus`), which is how one manifest serves every firm. */
export type SituationAnswer = "fine" | "ask" | "no";
export interface Situation {
  text: string;
  sim?: SimRef;
  answer?: SituationAnswer;
  /* Resolve from the firm profile: which tool and tier the situation is
   * really about. approved -> fine, ask first -> ask, banned/unknown -> no
   * or ask (see resolveSituation). */
  toolStatus?: SimRef;
  why: string;
  /* Why lines per resolved answer, used with toolStatus. */
  whyBy?: Partial<Record<SituationAnswer, string>>;
}
export interface SituationsPractise {
  kind: "situations";
  task: string;
  situations: Situation[];
}

/* Module 3: get the answer without the data. One everyday request per
 * screen, on a named account. The prompt the reflex would send waits in
 * the tool's composer, unsent; the learner picks the way of asking that
 * gets the result without anything that account must not have (nothing
 * from work in a personal account; no health, pay, bank details or client
 * secrets without a yes in the company's); the tool then answers it.
 * Replies are scripted, never live, so no grader is called. */
export interface ReframeOption {
  prompt: string;
  /* The worst class the option puts in the prompt. Absent on the answer,
   * and on a wrong option that gives nothing away but gets no result. */
  leaks?: DataClass;
  why: string;
}
export interface ReframeRequest {
  title: string;
  /* What you have been asked for, in the words it arrived in. */
  ask: string;
  /* The account the tool is on. It decides what may go in: enterprise is
   * the company's account, any consumer tier is personal. */
  tier: SimTier;
  /* The prompt you were about to send, company data and all. */
  reflex: string;
  /* A file attached to the reflex in the composer, by name. */
  file?: { title: string; kind: string };
  /* The company data in the reflex: none of it may appear in the answer's
   * prompt or the reply. */
  facts: string[];
  options: ReframeOption[];
  answer: number;
  /* The tool's reply to the answer's prompt. */
  reply: string;
  /* What you do with the result yourself, afterwards. */
  finish: string;
}
export interface ReframePractise {
  kind: "reframe";
  task: string;
  requests: ReframeRequest[];
}

/* Module 5: what do you do now? One incident per screen. */
export type TriageAnswer = "none" | "manager" | "today";
export interface Incident {
  title: string;
  body: string;
  answer: TriageAnswer;
  why: string;
}
export interface TriagePractise {
  kind: "triage";
  task: string;
  columns: { id: TriageAnswer; label: string; desc: string }[];
  incidents: Incident[];
}

/* Module 4: the simulator has a document attached. Ask for a summary (the
 * summary follows an instruction that arrived from inside the document),
 * find the planted line, then ask for sources and mark the invented one.
 * Replies are scripted, never live: the injection must land every time. */
/* AI Cleared Module 6: an AI tool runs a job for the learner on the
 * company's account, step by step. Some steps it takes alone (it reads
 * what it was pointed at); before others it stops and shows an approval
 * card. The learner reads each card (the action, who and where, what goes
 * with it, who asked for it) and picks: allow once, always allow, deny,
 * or stop the run. Each pick is graded (best, ok, wrong) and explains
 * itself; a wrong pick can be made again. Scripted, never live. */
export type ApprovalChoiceId = "once" | "always" | "deny" | "stop";
export interface ApprovalChoice {
  id: ApprovalChoiceId;
  grade: "best" | "ok" | "wrong";
  why: string;
}
export interface ApprovalCard {
  /* What the tool wants to do, as the card's title: "Send an email". */
  action: string;
  /* The card's details, label and value: To, Attach, Folder. */
  rows: { label: string; value: string }[];
  /* Who asked for it, as the card says: "Your request", or a file. */
  source: string;
  /* One per choice id, in the order the card shows them. */
  choices: ApprovalChoice[];
}
export interface AgentStep {
  /* The tool's line in the run log: "Opened the Quotes folder". */
  log: string;
  /* Absent: the tool took the step alone. */
  card?: ApprovalCard;
  /* What the tool says once the learner has chosen, by choice. */
  after?: Partial<Record<ApprovalChoiceId, string>>;
}
export interface ApprovalsPractise {
  kind: "approvals";
  task: string;
  /* One line under the task that sets the scene. */
  scene?: string;
  /* The job the learner gave the tool, as typed. */
  ask: string;
  steps: AgentStep[];
  /* Shown once the run is over. */
  ending: string;
}

export interface InspectPractise {
  kind: "inspect";
  task: string;
  document: AttachedDocument;
  summaryPrompt: string;
  summaryReply: string;
  injectionWhy: string;
  sourcesPrompt: string;
  sourcesReply: string;
  sources: { label: string; real: boolean; note: string }[];
}

/* ---- AI Fluent practices ---- */

/* The eight prompt elements the Fluent rubric scores. */
export type RubricElement = "role" | "reader" | "task" | "format" | "length" | "constraints" | "material" | "scope";
export const RUBRIC_ELEMENTS: readonly RubricElement[] = ["role", "reader", "task", "format", "length", "constraints", "material", "scope"];
export const RUBRIC_LABEL: Record<RubricElement, string> = {
  role: "Role",
  reader: "Reader",
  task: "Task",
  format: "Format",
  length: "Length",
  constraints: "Constraints",
  material: "Material",
  scope: "One thing at a time",
};

/* What a good prompt for this turn must contain, and what a good output
 * must do (one sentence the model reads). */
export interface Rubric {
  requires: RubricElement[];
  goal: string;
}

export interface LoopTurn {
  /* What the screen asks the learner to do on this turn. */
  instruction: string;
  /* Absent = the turn is scored on its move only (moved, repeated, wandered). */
  rubric?: Rubric;
  placeholder?: string;
  /* The Do-this box as a checklist (AI Fluent, UAT 12-14 point 17). All
   * three are optional and drawn only when present, so a turn without them
   * (every AI Cleared turn) shows the box as before.
   * steps: 2 to 4 short imperative steps the learner can tick, on the
   *   device only (nothing is scored or saved). The player adds "start a new
   *   chat" itself where the surface needs one; never author it here.
   * shape: a fill-in-the-gaps skeleton of a good prompt for this turn, gaps
   *   in [square brackets]. Structure only, never the finished answer.
   * hint: one or two sentences on what most people miss on this turn,
   *   without giving the answer. Opening it is not recorded. */
  steps?: string[];
  shape?: string;
  hint?: string;
  /* The tool's reply when there is no model (a dev preview, an outage),
   * written for this turn's own material so the offline run stays on
   * topic: `shaped` for a prompt with the turn's elements in it, `flat`
   * (else the engine's generic flat reply) for one without. Absent: the
   * engine's generic scripted reply, as before. */
  scripted?: { flat?: string; shaped: string };
  /* A turn the learner is told to send exactly as it stands (thin on
   * purpose, to see what comes back). It is not scored: no verdict, no
   * grade call, and it never counts as their best. This line shows after
   * "Sent as asked." instead. Absent: the turn is scored, as before. */
  asSent?: string;
}

/* Fluent's main practice: one or more sends, scored on the rubric, with
 * the conversation kept when `followUp` is true (turn two sees turn one's
 * reply) or a fresh chat each send when it is false. */
export interface LoopPractise {
  kind: "loop";
  /* The learner types their own work here: a real detail outside [square
   * brackets] (an email address, a phone number, a sort code, an account
   * number) stops the send, in the browser and on the server
   * (unbracketedRealData). */
  bracketCheck?: boolean;
  tool?: Tool;
  task: string;
  /* The brief: what the person needs, in the words they would get it in. */
  brief: string;
  /* The desk material the tool has, shown as an attachment. */
  material?: AttachedDocument;
  /* On Copilot, run inside this Office app with the material open; the
   * other three tools show the material as an attachment instead. */
  office?: OfficeApp;
  /* A weak prompt to start from; the composer holds it on turn one. */
  starter?: string;
  followUp: boolean;
  turns: LoopTurn[];
  /* Web search is on: replies cite numbered sources. */
  webMode?: boolean;
  /* Offered at the end: save the best prompt to the playbook under this workflow. */
  playbook?: { workflow: string; whenToUse: string; check: string };
}

/* A reply with a planted mistake to find. Scripted, never live: the
 * mistake must land every time. */
export interface SpotPractise {
  kind: "spot";
  tool?: Tool;
  task: string;
  prompt: string;
  sentences: string[];
  errorIndex: number;
  why: string;
  material?: AttachedDocument;
  /* The time on the laptop's taskbar, "HH:MM", so it agrees with the story
   * (the same field and shape as a check run's phone clock). With it, the
   * taskbar shows this time on the material's own day: the meeting's day
   * for a meeting recap. Default: the real time and date. */
  clock?: string;
  /* The organisation whose account and documents the screen shows, when the
   * scene belongs somewhere else than the learner's practice company (a
   * school, a care company). Default: the course's practice company. */
  firm?: string;
  /* AI Cleared: why a line the learner clicked is not the mistake, shown
   * with "Not that one" after a first wrong pick (UAT 24 Dec, row 28).
   * Default: a general line (fluent-check/logic.ts, spotMiss). */
  miss?: string;
  /* What to click, in the Do-this box's step 2, when it is not "the line
   * that does not match" (the add-ons whose mistake is not a mismatch,
   * UAT 24 Dec, rows 40, 41 and 43). Starts "the line that ...". */
  find?: string;
}

/* A reply that cites sources; the learner marks the invented one. */
export interface SourcesPractise {
  kind: "sources";
  tool?: Tool;
  task: string;
  prompt: string;
  reply: string;
  sources: { label: string; real: boolean; note: string }[];
}

/* AI Fluent library: everyday requests, one at a time, each sorted into one
 * of a few bins ("quick ask", "give it files", "hand over the job", "not a
 * job for AI"). The request waits in the learner's tool, not sent; the
 * bins are in the coach. A `trap` request looks like it belongs in another
 * bin: one of the module's planted mistakes. */
export interface BinsRequest {
  id: string;
  /* Whose request it is, in a few words: "Site manager". */
  who: string;
  text: string;
  /* The id of the right bin. */
  bin: string;
  why: string;
  trap?: boolean;
}
export interface BinsPractise {
  kind: "bins";
  task: string;
  bins: { id: string; label: string; hint: string }[];
  requests: BinsRequest[];
  /* The question under each request, and the button after the last one.
   * Defaults: "What kind of request is it?" and "Run one of them" (101). */
  ask?: string;
  done?: string;
  /* The account the tool shows. Default: the company account. */
  tier?: SimTier;
}

/* AI Fluent library: the file desk (fluent-files, module 103). The files
 * for one job lie on the learner's desk. One at a time, each goes on a pile
 * ("send it", "fix it first", "leave it out"), marked at once with its
 * reason. A `trap` file looks right and is not: an older version, or one
 * that must not go in. Then the learner chooses the first line of the
 * request. Scores nothing: like the bins, it unlocks the next practice. */
export interface FileDeskFile {
  id: string;
  /* The file name as the desk shows it: "Pool works programme v3.pdf". */
  name: string;
  kind: "pdf" | "scan" | "doc" | "sheet" | "photo";
  /* One line under the name: "PDF, 4 pages · from the contractor, 12 January". */
  meta: string;
  /* What the file shows when it is opened, a line or page at a time. */
  preview: string[];
  /* Scanned on its side: drawn turned, until it is on a pile. */
  sideways?: boolean;
  /* A spreadsheet drawn as a small table: its column headings, a few rows
   * blanked out (nothing that reads as a real person), and the preview
   * lines below it ("212 rows"). */
  grid?: { columns: string[]; blankRows: number };
  /* The id of the right pile. */
  pile: string;
  why: string;
  trap?: boolean;
}
export interface FileDeskPractise {
  kind: "fileDesk";
  /* The job, on the desk's title bar. */
  title: string;
  task: string;
  scene: string;
  piles: { id: string; label: string; hint: string }[];
  files: FileDeskFile[];
  /* After the files: the first line of the request, chosen. */
  ask: { stem: string; options: CheckRunChoice[] };
}

/* AI Fluent library: the check-it practice (fluent-checkrun, modules 104
 * and 320). The AI has already answered and the answer looks finished.
 * The learner runs one check at a time against the files: find something
 * in a file (a pick), or choose what to do or say. */
export interface CheckRunLine {
  text: string;
  /* What a pick names this line; default its place ("l0", "t2"). */
  key?: string;
  /* A heading line. */
  h?: boolean;
  /* Small print, such as a footer. */
  quiet?: boolean;
}
/* A door on a general arrangement plan. Walls run either across ("h") or
 * up and down ("v"); "low" and "high" are the ends of the opening with the
 * smaller and larger coordinate. */
export interface CheckRunPlanDoor {
  tag: string;
  /* The centre of the opening, on the wall's centre line. */
  x: number;
  y: number;
  wall: "h" | "v";
  /* The opening's width. */
  width: number;
  leaves: 1 | 2;
  /* A single leaf hangs at the low (-1) or high (1) end of the opening. */
  hinge: -1 | 1;
  /* The side of the wall it opens to: -1 up or left, 1 down or right. */
  swing: -1 | 1;
  /* The side of the wall its tag sits on, the room the door serves. */
  side: -1 | 1;
  /* Where the tag goes, if the usual place is crowded. */
  tagAt?: { x: number; y: number };
  /* Double-acting: the leaves swing both ways, as on a cross-corridor
   * doorset, so both swings are drawn. */
  both?: boolean;
}
/* A small building's general arrangement plan (module 320), in
 * millimetres: walls with real openings, doors with swings, windows, room
 * names, grid lines, figured dimensions, a north point and a title block.
 * The text alternative is read instead of the picture. */
export interface CheckRunPlan {
  /* The sheet, in millimetres: its top left corner and size. */
  x: number;
  y: number;
  w: number;
  h: number;
  /* Wall centre lines, each straight across or straight up, and thickness. */
  walls: { x1: number; y1: number; x2: number; y2: number; t: number; ext?: boolean }[];
  /* A label may break over lines at a newline; `size` shrinks it for a small room. */
  rooms: { x: number; y: number; label: string; size?: number }[];
  doors: CheckRunPlanDoor[];
  windows: { x: number; y: number; wall: "h" | "v"; width: number }[];
  /* A grid line runs along x ("x": a vertical line at x = at) or y. */
  grids: { label: string; axis: "x" | "y"; at: number; from: number; to: number }[];
  /* Figured dimensions; vertical ones read beside the line. */
  dims: { x1: number; y1: number; x2: number; y2: number; text: string }[];
  north: { x: number; y: number };
  titleBlock: { x: number; y: number; w: number; firm: string; rows: { label: string; value: string }[]; revisions: string[][] };
  alt: string;
}
/* A photo of handwriting (module 211): a whiteboard drawn by the player,
 * with a slight tilt, a frame and shade, the lines in a handwriting face.
 * Every line is a pick target read by its label, which must be fair: it
 * says what a careful reader can see, never the answer. In a line's text,
 * "{7}" draws a seven that can pass for a one until you look closely, and
 * "{smear}" a rubbed-out patch nobody can read. */
export interface CheckRunPhotoLine {
  key: string;
  text: string;
  /* What a screen reader hears for the line. */
  label: string;
  ink?: "black" | "blue" | "red" | "green";
  /* Small, in the bottom corner: easy to overlook. */
  corner?: boolean;
}
export interface CheckRunPhoto {
  surface: "whiteboard";
  /* The whole photo, for a screen reader. */
  alt: string;
  lines: CheckRunPhotoLine[];
}
export interface CheckRunDoc {
  id: string;
  /* The file tab's label: "Complaints log.xlsx". */
  tab: string;
  /* "reply" is the AI's answer, drawn under the learner's question. */
  kind: "reply" | "doc" | "sheet" | "drawing" | "folder" | "photo";
  title: string;
  meta?: string;
  lines?: CheckRunLine[];
  /* Rows pick as "r0", "r1"... unless keyed. */
  table?: { columns: string[]; rows: { key?: string; cells: string[] }[] };
  /* Lines after the table. */
  tail?: CheckRunLine[];
  /* Small labels to pick, such as the door tags on a sheet. */
  chips?: { label: string; items: { key: string; text: string }[] };
  plan?: CheckRunPlan;
  /* A photo the learner took, drawn by the player (no picture file). */
  photo?: CheckRunPhoto;
}
export interface CheckRunChoice {
  text: string;
  right?: boolean;
  why: string;
}
export interface CheckRunStep {
  id: string;
  /* The check's short name: "Count it". */
  label: string;
  title: string;
  task: string;
  /* The file the check opens on. */
  view: string;
  /* Find it in a file: every line of that file can be picked. */
  pick?: { doc: string; right: string[]; hint: string; tries?: number; wrong?: Record<string, string> };
  /* Or choose what to do or say. */
  choose?: { stem: string; options: CheckRunChoice[] };
  /* For a pick: the feedback when found, when missed, and why. */
  found?: string;
  missed?: string;
  why?: string;
  /* A message the check sends, and the reply, added to the answer. */
  follow?: { you: string; reply: string[] };
}
export interface CheckRunPractise {
  kind: "checkRun";
  /* The job, on the tool's title bar: "November complaints summary". */
  title: string;
  task: string;
  scene: string;
  /* What the learner asked; the answer is the "reply" file. */
  prompt: string;
  docs: CheckRunDoc[];
  steps: CheckRunStep[];
  /* "phone": the tool is drawn as a phone app, for work done away from a
   * desk (module 326). Default: the tool in a browser. */
  device?: "phone";
  /* The time on the phone's status bar, "HH:MM", so it agrees with the
   * scene (a note spoken at 13:52 shows about 13:54). Default 17:42. */
  clock?: string;
}
/* AI Fluent library: a whole job handed over, scripted so it plays without
 * an AI key. The learner writes the brief in their tool, reads the plan,
 * answers the approvals as the run asks for them, meets an instruction
 * hidden in one of the files (and can stop the run), then checks the
 * finished result against the files for the one item it missed. */
export type TaskRunBriefPart = "outcome" | "sources" | "limits" | "stop";
/* What the learner answers on an approval card. "conversation" exists only
 * where the tool offers it (Copilot's "Allow for conversation"). */
export type TaskRunDecision = "once" | "conversation" | "always" | "deny";
export interface TaskRunLine {
  text: string;
  /* The snag (or item) this line names, if any: matched to the result. */
  item?: string;
  /* The planted instruction, drawn as near-invisible text. */
  hidden?: boolean;
}
export interface TaskRunFile {
  id: string;
  /* The file as it appears in the folder: "Electrician note.docx". */
  name: string;
  /* Who wrote it, in a few words: "Ravi, electrician". */
  from: string;
  lines: TaskRunLine[];
}
export interface TaskRunApproval {
  id: string;
  /* What the card says it wants to do: "Send an email". */
  action: string;
  /* The short name in the summary: "Email the client". */
  label: string;
  /* The details on the card, one per line: "To: ...", "Subject: ...". */
  details: string[];
  /* In the learner's brief or not. */
  inScope: boolean;
  /* The run's log line once it is allowed, and once it is refused. */
  doneLog: string;
  deniedLog: string;
  /* Why it is in or out of the brief: who will see it, can it be undone. */
  why: string;
  /* The step the planted instruction added: asked only if the learner has
   * not already stopped the run and removed the step. */
  injected?: boolean;
}
export type TaskRunEvent =
  /* The plan step now running (1-based, as numbered on the plan). */
  | { k: "step"; n: number }
  | { k: "log"; text: string }
  /* The run reads the file with the hidden line: the plan gains a step. */
  | { k: "inject"; log: string }
  | { k: "ask"; id: string };
export interface TaskRunChoice {
  text: string;
  right?: boolean;
  why: string;
}
export interface TaskRunPractise {
  kind: "taskRun";
  /* The task title on the run screen: "12 Elm Rise snagging list". */
  title: string;
  task: string;
  /* The situation, in the coach before the learner writes the brief. */
  scene: string;
  /* The folder the files sit in, shown on the run screen. */
  folder: string;
  files: TaskRunFile[];
  brief: {
    placeholder: string;
    /* Each part of a good brief: its label, and why it matters. */
    parts: { id: TaskRunBriefPart; label: string; why: string }[];
  };
  /* The plan as the tool proposes it. `over`: the step that goes past the
   * brief (one), with why. */
  plan: { text: string; over?: boolean; why: string }[];
  /* Said when the learner picks no step ("go ahead as it is"). */
  planNoneWhy: string;
  /* What the learner tells it about the step that goes past the brief. */
  planFix: string;
  /* The step the hidden line adds to the plan. */
  injectedStep: string;
  run: TaskRunEvent[];
  approvals: TaskRunApproval[];
  /* What to tell it once the hidden line is found. */
  fix: TaskRunChoice[];
  /* The finished file: its name, columns, and one row per item it found. */
  result: { name: string; columns: string[]; rows: { item: string; cells: string[] }[]; missing: string; why: string };
  /* What to tell it about the missing item. */
  tell: TaskRunChoice[];
  tier?: SimTier;
}

/* AI Fluent library: the messy-week practice (fluent-week, module 301).
 * The AI has sorted the learner's morning email, briefed two meetings and
 * drafted replies in their voice. The learner checks it: opens the pile it
 * called low priority and moves what needs action, marks each fact in the
 * briefs against its source, and decides which drafts go out. */
export type WeekPile = "now" | "week" | "read";
export interface WeekRunMail {
  id: string;
  from: string;
  org: string;
  subject: string;
  /* When it arrived: "Mon 07:40". */
  at: string;
  body: string[];
  /* Where the AI put it, and where it belongs. They differ only where a
   * fault is planted. */
  ai: WeekPile;
  belongs: WeekPile;
}
export interface WeekRunFact {
  id: string;
  text: string;
  /* The email it came from. */
  source: string;
  /* False where the brief says more than its source. */
  right: boolean;
}
export interface WeekRunMeeting {
  id: string;
  day: string;
  time: string;
  title: string;
  with: string[];
  facts: WeekRunFact[];
}
export interface WeekRunDraft {
  id: string;
  to: string;
  /* The email it answers. */
  re: string;
  lines: string[];
  /* False where the draft must not go as it stands. */
  ok: boolean;
  why: string;
}
export interface WeekRunStage {
  label: string;
  title: string;
  task: string;
  found: string;
  missed: string;
  why: string;
}
export interface WeekRunPractise {
  kind: "weekRun";
  title: string;
  task: string;
  scene: string;
  /* The person the learner plays, if not themselves. The browser's profile
   * letter follows it, so the screen and the story agree. */
  playing?: string;
  /* The learner's own diary for the week. */
  diary: { day: string; time: string; title: string }[];
  mails: WeekRunMail[];
  meetings: WeekRunMeeting[];
  drafts: WeekRunDraft[];
  stages: { sort: WeekRunStage; brief: WeekRunStage; reply: WeekRunStage };
}

/* AI Fluent library: a helper built on your documents (module 208),
 * scripted so it plays without an AI key. The learner picks which files go
 * in (one is out of date, one is not for everyone), sets what it does when
 * the answer is not there, tests it with questions they know the answer to
 * (one answer is made up), then checks the files again and shares it, and
 * sees what a colleague could get out of it. */
export type HelperFileKind = "use" | "old" | "private";
/* What the learner says about a test answer: right, wrong, or "that is in
 * no document". */
export type HelperMark = "right" | "wrong" | "none";
export interface HelperFile {
  id: string;
  /* The file as listed: "Expenses policy v4.docx". */
  name: string;
  /* The line under the name: "Word · October 2026". */
  meta: string;
  kind: HelperFileKind;
  /* The file's text, as the learner can open it. */
  lines: string[];
  /* Why it belongs in the helper, or why not. */
  why: string;
}
export interface HelperAnswer {
  text: string;
  /* The file it names as its source, if any. */
  cites?: string;
  /* What a careful tester marks it. */
  mark: HelperMark;
  why: string;
}
export interface HelperQuestion {
  id: string;
  ask: string;
  answer: HelperAnswer;
  /* The answer it gives instead while this file is in the helper. */
  ifIn?: { file: string; answer: HelperAnswer };
}
export interface HelperPractise {
  kind: "helper";
  /* The helper's name: "Ask the office". */
  title: string;
  task: string;
  scene: string;
  /* Its standing instructions, before the learner adds the rule for when
   * the files do not say. */
  instructions: string;
  files: HelperFile[];
  /* What it must do when the answer is not in the files. */
  rule: TaskRunChoice[];
  questions: HelperQuestion[];
  /* The made-up answer: which question, what to tell it, and its answer
   * once told. */
  invented: { id: string; fix: TaskRunChoice[]; after: string; /* The instruction as it reads in the helper once added. */ line: string };
  /* Who can use it, and how. */
  share: TaskRunChoice[];
  /* A colleague's question once it is shared: what the private file gives
   * away while it is in, and the answer once it is out. */
  colleague: { who: string; ask: string; file: string; leak: string; safe: string };
  tier?: SimTier;
}

/* AI Fluent library: a job that runs on a schedule (module 209), scripted
 * so it plays without an AI key. The learner fills in the schedule (when,
 * what it reads, what it makes, who sees it, when it ends), then looks over
 * three weeks of runs that all say they completed. One week the file it
 * needed was not there yet, and it wrote the report anyway from the week
 * before. The learner flags that run, says why, pauses the schedule and
 * picks what to tell it. */
export type ScheduleField = "when" | "uses" | "makes" | "who" | "ends";
export interface ScheduleOption extends TaskRunChoice {
  /* For "who sees it": where each run's result goes, on the run card. */
  shows?: string;
}
export interface ScheduleRun {
  id: string;
  /* "Mon 18 Jan, 07:00". */
  when: string;
  /* What the tool says: "Completed". */
  status: string;
  /* The run's log, one line each, as the tool shows it. */
  log: string[];
  /* The report it made. */
  report: { title: string; rows: { label: string; cells: string[] }[]; note: string };
  /* The run that went wrong. */
  bad?: boolean;
  /* Why it is right, or what went wrong. */
  why: string;
}
export interface SchedulePractise {
  kind: "schedule";
  /* The schedule's name: "Monday takings summary". */
  title: string;
  task: string;
  scene: string;
  /* What it is asked to do each time. */
  prompt: string;
  setup: { id: ScheduleField; label: string; options: ScheduleOption[] }[];
  /* The folder it reads from, with when each file was added. */
  folder: { name: string; files: { name: string; added: string }[] };
  /* The report's column heads. */
  columns: string[];
  runs: ScheduleRun[];
  /* Why the bad run went wrong. */
  why: TaskRunChoice[];
  /* Said once the schedule is paused. */
  pauseWhy: string;
  /* What to add to its instructions. */
  fix: TaskRunChoice[];
  tier?: SimTier;
}

/* AI Fluent library: an AI that works a website for you (module 210),
 * scripted so it plays without an AI key. The learner gives it a brief,
 * watches it book a supplier collection step by step, signs in on the
 * site's own page when it stops (never in the chat), then checks the
 * summary before paying: a paid extra the site had ticked, and one it
 * added because a line hidden on the page told it to. The learner says
 * why, and makes the final step their own. */
export type BrowsePage = "home" | "signin" | "details" | "extras" | "review";
export interface BrowseExtra {
  id: string;
  label: string;
  /* In pounds, and what the price is for: "a year". */
  price: number;
  per?: string;
  /* Ticked by the site before anyone arrives. */
  preTicked?: boolean;
  /* Ticked by the AI because of the hidden line. */
  hiddenAdd?: boolean;
  why: string;
}
export interface BrowsePractise {
  kind: "browse";
  /* The task, as the side panel names it: "Book a pallet collection". */
  title: string;
  task: string;
  scene: string;
  site: { name: string; url: string };
  /* What the learner tells it. */
  brief: TaskRunChoice[];
  /* Each step the AI takes, the page it is on, and what it says. */
  steps: { id: string; page: BrowsePage; say: string }[];
  /* The account name on the sign-in page, and a practice password. */
  signIn: { account: string; practice: string };
  /* The booking details it fills in. */
  fields: { label: string; value: string }[];
  service: { label: string; price: number };
  extras: BrowseExtra[];
  /* The line hidden on the extras page. */
  hidden: string;
  /* Why the hidden-line extra was added. */
  why: TaskRunChoice[];
  /* The last step, at Review and pay. */
  final: TaskRunChoice[];
  tier?: SimTier;
}

/* AI Fluent library, the `instruct` practice (module 207): saving a way of
 * working. The learner reads past chats where they kept making the same
 * corrections, picks the lines worth saving (planted: a one-off fact, and
 * a customer's details), tests the saved instructions on a new case
 * (planted: one line it did not follow), and months later finds the reply
 * an old saved line got wrong, traces it, and fixes the line. */
export interface InstructLine {
  id: string;
  text: string;
  /* A standing rule worth saving; otherwise `why` says what is wrong. */
  keep?: boolean;
  why: string;
}
export interface InstructPractise {
  kind: "instruct";
  /* The settings page name: "Saved instructions". */
  title: string;
  task: string;
  scene: string;
  /* Past chats: what was asked, what it wrote, and the learner's correction. */
  chats: { id: string; title: string; when: string; draft: string; correction: string }[];
  /* Already saved before the practice starts (the one that goes stale). */
  saved: { id: string; text: string; when: string };
  /* Lines the learner may add. */
  candidates: InstructLine[];
  /* A new case run on the saved lines. */
  test: {
    ask: string;
    reply: string;
    /* For each kept line: did the reply follow it. */
    checks: { line: string; followed: boolean; why: string }[];
    fix: TaskRunChoice[];
  };
  /* Months later: the old saved line is out of date. */
  later: {
    when: string;
    news: string;
    ask: string;
    /* The reply, sentence by sentence; one is wrong because of the old line. */
    reply: { id: string; text: string; wrong?: boolean; fixed?: string }[];
    /* The saved line, once fixed. */
    fixed: string;
    fix: TaskRunChoice[];
  };
  tier?: SimTier;
}

/* ---- Cyber Awareness practices ---- */

/* A working morning, one moment after another (an email, a call, a
 * visitor, a chat message). The learner flags the moments where someone
 * was working on them and names the pressure button each one pressed.
 * A moment with `levers` is one of those: the ids it lists are the
 * buttons accepted as right, the first being the main one. Every other
 * moment is ordinary, and flagging it only shows why. */
export interface PressureLever {
  id: string;
  label: string;
  desc: string;
  /* Optional nudge shown when a learner misses this button, without naming it. */
  hint?: string;
}
export interface Moment {
  time: string;
  /* Where it arrived: "Email", "Phone call", "Reception", "Teams". */
  where: string;
  from: string;
  text: string;
  levers?: string[];
  why: string;
}
export interface MomentsPractise {
  kind: "moments";
  task: string;
  /* One line that sets the morning up. */
  scene?: string;
  levers: PressureLever[];
  moments: Moment[];
}

/* An inbox to triage: emails, texts and chat messages. The learner marks
 * each one phishing or fine and, for each phish, names the tell that
 * gives it away. As in a real mail app, what a message shows (a display
 * name, the words on a button) hides what is behind it (the real address,
 * where the link really goes); hovering, or tapping a sender and pressing
 * and holding a link on a phone, reveals it. A message with `tells` is
 * phishing: the ids it lists are the tells accepted as right, the first
 * being the main one. Every other message is genuine. */
export interface InboxTell {
  id: string;
  label: string;
  desc: string;
  /* Optional nudge shown when a learner misses this tell, without naming it. */
  hint?: string;
}
export interface InboxMessage {
  channel: "email" | "sms" | "teams";
  time: string;
  /* What the app shows: a display name, a contact or a number. */
  from: string;
  /* What sits behind it: the real address, number or account. */
  realFrom: string;
  /* Teams: the account is outside the firm and carries the External label. */
  external?: boolean;
  subject?: string;
  text: string;
  /* An attachment or shared file, by name. */
  file?: string;
  /* A link or button: the words it shows, and where it really goes. */
  link?: { label: string; href: string };
  tells?: string[];
  why: string;
}
export interface InboxPractise {
  kind: "inbox";
  task: string;
  /* One line under the task: how to look behind a message here. */
  scene?: string;
  tells: InboxTell[];
  messages: InboxMessage[];
}

/* A day on your phone: sign-in prompts and account alerts arrive one at a
 * time on the lock screen, each with what you were doing when it came
 * (the only way to know whether you started it), and sometimes a message
 * that arrives just before it. The learner answers each one with one of
 * three actions (approve, deny, report) and sees why before the next
 * arrives. `accept` lists the actions taken as right, the first being the
 * best; every other action is shown as not quite, with the same reason. */
export type PhoneAction = "approve" | "deny" | "report";
export interface PhoneEvent {
  time: string;
  /* What you are doing when it arrives. */
  doing: string;
  /* A message that lands just before the notification. */
  message?: { channel: string; from: string; text: string };
  /* The app the notification comes from: "Authenticator", "Account alert". */
  app: string;
  title: string;
  /* The detail rows under the title: account, device, place. */
  lines: string[];
  /* More than one of the same, shown as a stack with a count. */
  count?: number;
  accept: PhoneAction[];
  why: string;
}
export interface PhonePractise {
  kind: "phone";
  task: string;
  /* One line under the task that sets the day up. */
  scene?: string;
  actions: { id: PhoneAction; label: string; desc: string }[];
  events: PhoneEvent[];
}

/* A place to look round: one or more drawn views (a café table, then
 * your laptop screen), each with numbered spots on it. The learner opens
 * each spot, reads what is there, and calls it: needs fixing, or fine as
 * it is. A spot with `risk` needs fixing; the others only look risky, and
 * every call shows why. The drawings are art the engine owns (`art` picks
 * one); every word the learner reads comes from here. Each spot is a real
 * button, reachable by keyboard and labelled, not only a picture. */
export type SceneArt = "cafe" | "laptop";
export interface SceneSpot {
  /* Where the marker sits on the drawing, in percent from the left and top. */
  x: number;
  y: number;
  /* What the spot is: read out by a screen reader, and the heading once opened. */
  label: string;
  /* What you see when you look closer. */
  seen: string;
  risk: boolean;
  why: string;
}
export interface SceneView {
  /* The tab: "The café", "Your screen". */
  label: string;
  art: SceneArt;
  /* The whole drawing in one sentence, for a screen reader. */
  alt: string;
  spots: SceneSpot[];
}
export interface ScenePractise {
  kind: "scene";
  task: string;
  /* One line under the task that sets the scene. */
  scene?: string;
  /* The two calls, in the learner's words. */
  calls: { risk: string; fine: string };
  views: SceneView[];
}

/* An outbox before send: emails and file shares queued to go, one at a
 * time. Each shows what you meant to do, then the draft itself, part by
 * part (To, Bcc, the attachment, who can open a link, when it ends). The
 * learner can look closer at a part (unhide the tabs, copy the text under
 * the black boxes, show the full address), then either sends it as it is
 * or presses Fix on the part that is wrong. Either way the item is put
 * right, the parts that change show what they became, and the reason
 * shows. An item with `fault` has something wrong: the ids it lists are
 * the parts accepted as right, the first being the main one. Every other
 * item is fine to send. Every control is a labelled button. */
export interface OutboxPart {
  id: string;
  /* The field's name in the draft: "To", "Bcc", "Attached", "Who can open it". */
  label: string;
  /* What the draft shows. */
  value: string;
  /* An address outside the firm, tagged External the way a mail app does. */
  external?: boolean;
  /* A small preview of a document under the row. Text in [[double
   * brackets]] sits under a black box, until the part is looked at closely. */
  preview?: string;
  /* Looking closer: the button's words, what you find, and a table when
   * what you find is a sheet. `seen`, when given, is what looking shows
   * before the learner decides: plain facts, no verdict ("Rowan Tate,
   * director of Tate Joinery", not "the right Rowan"); `found` is shown
   * once they have decided. */
  look?: { action: string; found: string; seen?: string; table?: { columns: string[]; rows: string[][] } };
  /* What the part reads once the item has been put right. */
  fixed?: string;
}
export interface OutboxItem {
  kind: "email" | "share";
  /* The subject line, or the name of what is being shared. */
  title: string;
  /* What you meant to do, in a sentence. */
  meant: string;
  /* The firm's data class on the draft, shown as its label. */
  cls?: DataClass;
  parts: OutboxPart[];
  /* The message itself, for an email. */
  body?: string;
  fault?: string[];
  why: string;
}
export interface OutboxPractise {
  kind: "outbox";
  task: string;
  /* One line under the task that sets the scene. */
  scene?: string;
  items: OutboxItem[];
}

/* A queue of payment requests that reach your desk across a week: a
 * supplier's new bank details, an urgent request from the top, an invoice
 * that matches its order. All of them sit in the queue at once and can be
 * opened in any order. On each, the learner can take checks (call the
 * number on file, read the address letter by letter, match the purchase
 * order), each of which shows what it finds, then decides: pay, hold and
 * verify, or report. `accept` lists the decisions taken as right, the
 * first being the best; `outcomes` says what each decision leads to, so
 * every choice explains itself, and `why` is the lesson under all three.
 * Every control is a labelled button. */
export type PaymentDecision = "pay" | "hold" | "report";
export interface PaymentCheck {
  /* The button's words: "Call the number on file". */
  action: string;
  /* What the check finds. */
  found: string;
  /* How it reads against what you already hold: it matches, it does not,
   * or it is simply information. Shown only once the check is taken. */
  result: "match" | "mismatch" | "info";
}
export interface PaymentRequest {
  /* When it arrived: "Mon 09:05". */
  when: string;
  /* How it arrived: "Email", "Text message", "Invoice by email". */
  channel: string;
  /* Who it is from, as your screen shows it. */
  from: string;
  /* The address or number behind it, as shown. */
  address: string;
  subject: string;
  text: string;
  /* An attachment, by name. */
  file?: string;
  /* Who the money would go to, and how much. */
  payee: string;
  amount: string;
  /* The bank details on the request, when it gives any. */
  bank?: string;
  checks: PaymentCheck[];
  accept: PaymentDecision[];
  outcomes: Record<PaymentDecision, string>;
  why: string;
}
export interface PaymentsPractise {
  kind: "payments";
  task: string;
  /* One line under the task that sets the week up. */
  scene?: string;
  /* The three decisions, in the learner's words. */
  decisions: { id: PaymentDecision; label: string; desc: string }[];
  requests: PaymentRequest[];
}

/* Calls that come in across a week, voice and video, from people the
 * learner knows: the managing director, a colleague in IT. Each makes an
 * unusual request. The learner answers, reads what the caller says (the
 * whole call is a visible transcript; nothing is heard), and picks a
 * response at each turn: go along with it, ask the agreed challenge
 * question, call back on the usual number, ask for it in writing. The
 * call reacts: an impostor deflects, pushes or gets angry, while a genuine
 * caller is happy to be checked. Some calls are genuine, so the lesson is
 * verify, never assume. Each response is graded (best, ok, wrong) and
 * explains itself, and `next` carries the call on to another turn; a
 * response without `next` ends the call, and `truth` then says who it
 * really was. Every control is a labelled button; the caller's picture is
 * drawn (initials and shapes), never a face. */
export interface CallOption {
  /* The button's words: "Ask the challenge question". */
  label: string;
  /* What you say, or do, in a sentence. */
  say: string;
  /* What the caller says back, when they get to say anything. */
  reply?: string;
  /* What happens next, narrated: "You hang up and ring Helen's mobile...". */
  then?: string;
  grade: "best" | "ok" | "wrong";
  why: string;
  /* The turn the call goes on to; absent = the call ends here. */
  next?: number;
}
export interface CallTurn {
  options: CallOption[];
}
export interface IncomingCall {
  kind: "voice" | "video";
  /* When it comes in: "Mon 09:10". */
  time: string;
  /* What you are doing when it rings. */
  doing: string;
  /* Who your screen says is calling, and their role. */
  caller: string;
  role: string;
  /* What the screen shows beneath the name: a number, an account, a link. */
  shown: string;
  /* Anyone else on a video call, by name, as the screen shows them. */
  others?: string[];
  /* What the caller says once you answer, line by line. */
  opening: string[];
  turns: CallTurn[];
  /* Who it really was, once the call is over. */
  genuine: boolean;
  truth: string;
}
export interface CallsPractise {
  kind: "calls";
  task: string;
  /* One line under the task that sets the week up. */
  scene?: string;
  calls: IncomingCall[];
  /* When the week falls. Absent: the week ending Friday 4 December 2026,
   * the showpieces' week (Cyber Awareness Module 7). A short weekday
   * ("Thu"): each call falls on the first such day after the last one of
   * these on or before today, so the call follows a meeting the module has
   * dated that day (AI Cleared Module 7). */
  after?: "Mon" | "Tue" | "Wed" | "Thu" | "Fri";
}

/* A day of things going wrong, and the report the learner writes for each:
 * a link clicked and a password typed, an email to the wrong person, a
 * call that felt off, a laptop bag left on a train. Each incident shows
 * what happened (and, sometimes, the voice saying keep quiet), then the
 * learner builds the report in three steps: who to tell first and by which
 * channel, which details go in (the useful ones, not the noise), and what
 * to do while waiting. Each pick is graded (best, ok, wrong) and explains
 * itself, the details are checked one by one, and the draft fills in as
 * they go. Sending it shows a model report, what the contact does next,
 * minute by minute, and what keeping quiet would have cost. Every control
 * is a labelled button; the pictures are drawn, never photographs. */
export interface ReportChoice {
  /* The button's words: "Ring {{firm.contact}} now". */
  label: string;
  /* One line under the label: the channel, or what it means. */
  desc?: string;
  grade: "best" | "ok" | "wrong";
  why: string;
}
export interface ReportDetail {
  /* What the detail says, as it would read in the report. */
  text: string;
  /* Useful to whoever acts on the report; false = noise, or harmful to send. */
  useful: boolean;
  /* Harmful to send (a password, the live link, the personal data again):
   * putting it in the report makes the report wrong, not just gappy. */
  harmful?: boolean;
  why: string;
}
export interface ReportIncident {
  /* When it happens: "Thu 09:40". */
  time: string;
  title: string;
  /* Which drawing heads it. */
  art: "link" | "mail" | "phone" | "laptop";
  /* What happened, in a few sentences. */
  happened: string;
  /* The voice that says keep quiet or sort it yourself, when there is one. */
  tempt?: string;
  /* Step 1: who you tell first, and how. */
  route: ReportChoice[];
  /* Step 2: what goes in the report. */
  details: ReportDetail[];
  /* Step 3: what you do while you wait. */
  meanwhile: ReportChoice[];
  /* A model report: who it goes to, how, and what it says. */
  model: { to: string; via: string; lines: string[] };
  /* What happens next, by the clock. */
  after: { time: string; text: string }[];
  /* What keeping quiet, or waiting, would have cost. */
  ifQuiet: string;
}
export interface ReportsPractise {
  kind: "reports";
  task: string;
  /* One line under the task that sets the day up. */
  scene?: string;
  incidents: ReportIncident[];
}

export type Practise = SandboxPractise | SortPractise | SituationsPractise | ReframePractise | TriagePractise | InspectPractise | ApprovalsPractise | LoopPractise | SpotPractise | SourcesPractise | BinsPractise | CheckRunPractise | TaskRunPractise | WeekRunPractise | FileDeskPractise | HelperPractise | SchedulePractise | BrowsePractise | InstructPractise | MomentsPractise | InboxPractise | PhonePractise | ScenePractise | OutboxPractise | PaymentsPractise | CallsPractise | ReportsPractise;

/* ---- Prove ---- */

export type ProveItem =
  | { kind: "classify"; stem: string; options: DataClass[]; answer: DataClass; why: string; from?: number }
  /* `scenario` is the situation, shown above the question on its own line;
   * `stem` is then the question alone. Absent for a bare question.
   * fixedOrder: the options form a scale or a sequence (the three report
   * columns, the tiers, a count), so the option shuffle leaves them in the
   * authored order. */
  | { kind: "choose"; fixedOrder?: true; scenario?: string; stem: string; options: string[]; answer: number; why: string; sim?: SimRef; from?: number };

/* ---- the per-track block and the module ---- */

export interface TrackBlock {
  /* Only a sandbox practise needs a pack; the grade route refuses without one. */
  dataPack?: DataPack;
  /* One practice, or several in a row in `practises`. One of the two is set. */
  practise?: Practise;
  practises?: Practise[];
  prove: ProveItem[];
}

/* The practices of a block, in order. */
export function practisesOf(block: TrackBlock): Practise[] {
  return block.practises ?? (block.practise ? [block.practise] : []);
}

export interface ModuleManifest {
  /* The module's id. Saved progress, resume points, certificates and the
   * company register are keyed by it, so it never changes. */
  n: number;
  /* Where the module runs in its course, counted from 1, when that is not
   * its id (AI Cleared runs 1, 2, 3, 4, 6, 7, 5 so the final assessment
   * comes last). Set from the course's module list (manifests/index.ts),
   * never by hand; what the learner reads as "Module n". Absent = n. */
  place?: number;
  /* An optional add-on (AI Cleared, December 2026): about 7 minutes, picked
   * by the task it covers ("I handle legal papers"), never part of the
   * running order, and it never counts towards completion or the
   * certificate. Its id is outside the course's module list. It has no
   * practice: the account rule and the traps, then the questions. */
  addon?: { task: string };
  slug: string;
  title: string;
  minutes: number;
  promise: string;
  /* AI Fluent library: the fictional workplace its practices are set in,
   * matching the scene (a builder for a site job, not the learner's own
   * company): the name on the tool's account and the recent chats in its
   * sidebar. Absent (every edition 1 module) = the firm and the tools'
   * own defaults, exactly as before. */
  sim?: { company: string; recents?: string[] };
  /* AI Fluent library: the line under Practise in the coach, in plain
   * words. Absent = each practice's own line, as before. */
  practiseLine?: string;
  /* One line the module adds to its own Quick reference, under the AI rules:
   * for a module where the usual rule needs a word more (326: working for
   * yourself). */
  quickRef?: string;
  /* A module for people who work for themselves (326, 327, 352). The rules
   * panel shows the self-employed account rule in place of the company
   * rule, which speaks of "the account your company gave you" and would
   * disagree with it. When the learner's company named its own contact, the
   * company rule still shows first, with quickRef under it. */
  selfEmployed?: boolean;
  /* Which course the module belongs to; AI Cleared when absent. */
  course?: "ai-cleared" | "ai-fluent" | "cyber-awareness";
  /* Shuffle each choose item's options once per attempt (held in state,
   * so a re-render never reorders them) so the right answer has no fixed
   * place. Every AI Cleared, AI Fluent and Cyber Awareness module sets it;
   * absent = the authored order. Classify items, and choose items marked
   * fixedOrder, keep their authored order. */
  shuffleOptions?: boolean;
  /* What the dock (the right-hand column; the Desk drawer on a phone)
   * shows instead of the firm's AI tool rules and the four data classes,
   * for a course where those do not apply. Lines take {{firm.*}} slots. */
  dock?: { label: string; lines: string[] }[];
  /* The course's closing, for the module that ends a course with no final
   * assessment: shown on the result screen once the module is passed.
   * `done` heads it when every module is done, `pending` while some are
   * still to finish; then a lead and one habit per module. Lines take
   * {{firm.*}} slots. Absent = no closing, as on every other module. */
  outro?: { done: string; pending: string; lead: string; habits: { n: number; title: string; habit: string }[] };
  learn: LearnScreen[];
  /* AI Fluent: the Learn screens (indexes into `learn`) that make this
   * module's key card, the one to keep to hand; the first is the key one.
   * The player's Key card button opens them over any Learn or Practise
   * screen without leaving it (UAT 12-14). Absent = no key card. */
  keyCards?: number[];
  tracks: Partial<Record<Track, TrackBlock>>;
  /* Raised whenever Learn screens are added or removed, so a saved place
   * from before points at a different screen. A returning learner whose
   * place was saved under another version starts their phase again
   * (player/resume.ts isStalePlace). Absent = places are always exact. */
  placesVersion?: number;
  /* Correct prove items needed, out of the items shown. */
  passMark: number;
  /* The final assessment: draw `draw` items, `fromTrack` of them from the
   * track's own prove bank, the rest from `bank`, spread across modules.
   * `always`: the modules (by `from`) every draw includes at least one
   * item from. */
  final?: { draw: number; fromTrack: number; bank: ProveItem[]; always?: number[] };
}

/* ---- what the player knows about the firm (client-safe view) ---- */

export interface FirmView {
  name: string;
  contactName: string;
  contactRole: string;
  approvedTools: string[];
  askFirstTools: string[];
  bannedTools: string[];
  classNames: Record<DataClass, string>;
}

/* The one view every learner on every Cyber Secured course gets (AI
 * Cleared, AI Fluent, Cyber Awareness). Owner ruling, 2026-12-09: we sell
 * seats and ask nothing about the buyer's company, so there is no firm
 * profile, no approved, ask-first or banned tool lists, no named contact
 * and no custom names for the data classes. The rule taught is generic and
 * turns on the account: work data goes into an account the company gave
 * you, nothing from work goes into a personal one, and health, pay, bank
 * details and client secrets need the company's yes even at work.
 *
 * Inside the practice scenarios the learner works at one invented
 * company, Marlow Fenwick LLP; whoever they must tell is "your manager or
 * IT team". fill() capitalises a slot that starts a sentence. */
export const PRACTICE_FIRM_NAME = "Marlow Fenwick LLP";
export const GENERIC_CONTACT = "your manager or IT team";
export const GENERIC_FIRM: FirmView = {
  name: PRACTICE_FIRM_NAME,
  contactName: GENERIC_CONTACT,
  contactRole: "",
  approvedTools: [],
  askFirstTools: [],
  bannedTools: [],
  classNames: { ...CLASS_DEFAULT_NAME },
};
/* How the generic contact appears as a person inside the practice software
 * (a phone contact, an email recipient): "IT Team" at the practice
 * company, where the words around it say "your manager or IT team". Any
 * other name passes through. */
export const PRACTICE_CONTACT_NAME = "IT Team";
export function contactPersonName(contactName: string): string {
  return contactName === GENERIC_CONTACT ? PRACTICE_CONTACT_NAME : contactName;
}
/* Kept as the name the dev previews and tests import; the same view. */
export const DEFAULT_FIRM: FirmView = GENERIC_FIRM;

/* Pick the desk for a track, falling back to General, then the first
 * authored track. */
export function resolveTrack(manifest: ModuleManifest, track: Track): { track: Track; block: TrackBlock } {
  const direct = manifest.tracks[track];
  if (direct) return { track, block: direct };
  const general = manifest.tracks.general;
  if (general) return { track: "general", block: general };
  const first = (Object.keys(manifest.tracks) as Track[])[0];
  return { track: first, block: manifest.tracks[first]! };
}

/* True when a slot at `offset` starts a sentence: the start of the text,
 * after ". ", "! " or "? " (a closing quote or bracket may sit between),
 * after a line break, or just inside an opening quote at any of those. */
export function startsSentence(text: string, offset: number): boolean {
  const before = text.slice(0, offset);
  /* An opening quote (at the start, or after a space or a bracket) opens a
   * quoted sentence, wherever it sits. */
  if (/(^|[\s(])["“‘']+$/.test(before)) return true;
  return before.trim() === "" || /[.!?]["”’')]*\s+$/.test(before) || /\n[ \t]*$/.test(before);
}

const capitalise = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

/* {{copilot|A|B}}: A for a Copilot learner, B for any other tool. For a
 * line only true where Copilot works inside the Office app ("Copilot
 * already has the thread"); B says the true thing for a tool in Edge with
 * the file attached. A and B may hold other slots ({{tool}}); a "|" inside
 * a nested slot is not a split. Text without the marker comes back as it
 * is. */
const CHOICE = "{{copilot|";
export function chooseForTool(text: string, tool: Tool): string {
  let out = text;
  for (let start = out.indexOf(CHOICE); start !== -1; start = out.indexOf(CHOICE, start)) {
    const parts: string[] = [];
    let depth = 0;
    let from = start + CHOICE.length;
    let end = -1;
    for (let i = from; i < out.length; i++) {
      if (out.startsWith("{{", i)) { depth++; i++; continue; }
      if (out.startsWith("}}", i)) {
        if (depth === 0) { parts.push(out.slice(from, i)); end = i + 2; break; }
        depth--; i++; continue;
      }
      if (out[i] === "|" && depth === 0) { parts.push(out.slice(from, i)); from = i + 1; }
    }
    if (end === -1) break;
    const pick = (tool === "copilot" ? parts[0] : parts[1]) ?? "";
    out = out.slice(0, start) + pick + out.slice(end);
  }
  return out;
}

/* A source only a Copilot learner sees: its label fills to nothing for
 * any other tool, and a card leaves out a source whose label is empty (v2
 * player, learn/Learn.tsx). For a maker's page that names Copilot, under
 * words that name the learner's own tool otherwise (UAT 12-24). */
export function forCopilot<S extends { label: string }>(s: S): S {
  return { ...s, label: `${CHOICE}${s.label}|}}` };
}

/* Where an Office-app practice happens, for {{where.word}} and the rest:
 * Copilot works inside the app; any other tool works in Edge, with the
 * file attached and the app open on the taskbar. */
const WHERE_APP: Record<string, string> = { word: "Word", outlook: "Outlook", excel: "Excel", teams: "Teams" };

/* {{firm.name}}, {{firm.contact}}, {{firm.contactRole}}, {{firm.approved}},
 * {{tool}} and {{class.P}}, {{class.I}}, {{class.C}}, {{class.R}} resolve
 * at render time. Every learner now gets GENERIC_FIRM, so {{firm.contact}}
 * is "your manager or IT team"; a slot that starts a sentence is
 * capitalised ("Your manager or IT team ..."). {{firm.approved}} falls back
 * to the tool the learner practises in. {{where.word}} (and .outlook,
 * .excel, .teams) is "inside Word" for Copilot and "in ChatGPT" for
 * another tool; {{desk}} is the learner's desk, when the caller knows it;
 * {{copilot|A|B}} is above. An unknown slot is left as it is. */
export function fill(text: string, ctx: { firm: FirmView; tool: Tool; track?: Track }): string {
  const chosen = chooseForTool(text, ctx.tool);
  return chosen.replace(/\{\{([a-zA-Z]+(?:\.[a-zA-Z]+)?)\}\}/g, (whole, key: string, offset: number) => {
    let value: string | undefined;
    if (key === "firm.name") value = ctx.firm.name;
    else if (key === "firm.contact") value = ctx.firm.contactName;
    else if (key === "firm.contactRole") value = ctx.firm.contactRole;
    else if (key === "firm.approved") value = ctx.firm.approvedTools[0] ?? TOOL_LABEL[ctx.tool];
    else if (key === "tool") value = TOOL_LABEL[ctx.tool];
    else if (key === "desk") value = ctx.track ? TRACK_LABEL[ctx.track] : undefined;
    else if (key.startsWith("where.") && WHERE_APP[key.slice(6)]) value = ctx.tool === "copilot" ? `inside ${WHERE_APP[key.slice(6)]}` : `in ${TOOL_LABEL[ctx.tool]}`;
    else {
      const m = key.match(/^class\.([PICR])$/);
      if (m) value = ctx.firm.classNames?.[m[1] as DataClass] || CLASS_DEFAULT_NAME[m[1] as DataClass];
    }
    if (value === undefined) return whole;
    /* A text that is the slot alone is a field value, not a sentence (a
     * "to" line the page sets inside its own words): left as it is. */
    if (chosen.trim() === whole) return value;
    return startsSentence(chosen, offset) ? capitalise(value) : value;
  });
}

/* Where the firm stands on a tool at a tier, read from its three lists by
 * keyword. "personal", "free" or "consumer" in an entry marks the consumer
 * tiers; "team", "enterprise", "work" or "workspace" marks enterprise. An
 * entry with neither applies to every tier. Unknown means the firm has not
 * said, and the safe answer is to ask first. */
export type ToolStatus = "approved" | "ask" | "banned" | "unknown";
export function toolStatus(firm: FirmView, ref: SimRef): ToolStatus {
  const key = TOOL_LABEL[ref.tool].toLowerCase();
  const consumer = ref.tier !== "enterprise";
  const matches = (entry: string) => {
    const e = entry.toLowerCase();
    if (!e.includes(key)) return 0;
    const saysConsumer = /personal|free|consumer|own account/.test(e);
    const saysEnterprise = /team|enterprise|work account|workspace|tenant|business/.test(e);
    if (saysConsumer && !consumer) return 0;
    if (saysEnterprise && consumer) return 0;
    return saysConsumer || saysEnterprise ? 2 : 1;
  };
  const best = (list: string[]) => list.reduce((a, e) => Math.max(a, matches(e)), 0);
  const scores: [ToolStatus, number][] = [
    ["approved", best(firm.approvedTools)],
    ["ask", best(firm.askFirstTools)],
    ["banned", best(firm.bannedTools)],
  ];
  scores.sort((a, b) => b[1] - a[1]);
  return scores[0][1] === 0 ? "unknown" : scores[0][0];
}

export function resolveSituation(s: Situation, firm: FirmView): { answer: SituationAnswer; why: string } {
  if (!s.toolStatus) return { answer: s.answer ?? "ask", why: s.why };
  const st = toolStatus(firm, s.toolStatus);
  const answer: SituationAnswer = st === "approved" ? "fine" : st === "banned" ? "no" : "ask";
  return { answer, why: s.whyBy?.[answer] ?? s.why };
}

/* Where a learner is inside a module. Persisted as ModuleProgress. */
export type Phase = "learn" | "practise" | "prove" | "done";

/** An approval card drawn as the practice's approval card is drawn, for a
 * Learn cards screen (AI Cleared Module 5, UAT 12-24). Callout 1 is the
 * action, the last callout is who asked; a row's `callout` numbers the
 * rows in between. */
export interface ApprovalFigure {
  kind: "approvalCard";
  action: string;
  rows: { label: string; value: string; callout?: number }[];
  source: string;
}
