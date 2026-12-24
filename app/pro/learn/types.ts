import type { ComponentType } from "react";

/* Content contract for a Cyber Pro lesson. Lessons are content
 * (app/pro/lessons/weekNN.ts); the engine (LessonPlayer) is structure.
 * The four beats mirror the canon teaching loop: Learn -> See -> Try ->
 * Check. Rule from the Explorers engine: the manifest is data-only, so
 * authoring a lesson never touches engine code. */

/* ---- LEARN ---- */

export interface LearnCard {
  heading: string;
  /* Plain-English teaching paragraphs. Adult voice, no jargon before
   * it is defined. */
  body: string[];
  /* A few concrete examples of the idea, to help it land. */
  examples?: string[];
  /* One everyday analogy, set apart visually. */
  analogy?: { plain: string; realTerm: string };
  /* Optional captioned diagram slug the engine knows how to draw.
   * Superseded by `visual` (which also covers the two diagrams); kept for
   * the original Module 3 content. */
  diagram?: "hash-oneway" | "avalanche";
  /* An interactive or diagram visual the learner manipulates while they
   * read, so the idea is shown and done, not only described. The engine
   * maps the id to a component in learnVisuals.tsx. */
  visual?: LearnVisual;
  /* A short terminal session shown under the idea's text: only commands the
   * text already teaches. An output is shown only when it is exactly what a
   * simulator in this repo prints (studyPanels.test.ts checks it), otherwise
   * the command stands alone. */
  terminal?: TerminalSession;
  /* Code that is not a shell command (SQL, a settings file), shown as a
   * panel with one Copy button. Each line is word for word from the idea's
   * text or from the lab it belongs to (studyPanels.test.ts checks it). */
  code?: CodeSample;
}

export interface TerminalSession {
  /* The window's title, such as "analyst@web01: ~". */
  title?: string;
  lines: { cmd: string; out?: string[] }[];
}

export interface CodeSample {
  /* The language or file name, such as "SQL" or "/etc/ssh/sshd_config". */
  title: string;
  lines: string[];
}

/* The interactive / diagram visuals the Learn engine can render inline.
 * Each is a self-contained, theme-driven, reduced-motion-aware component
 * keyed by id; the manifest only names which one, the component carries
 * the concept (the same pattern as the original SVG diagrams). */
export type LearnVisual =
  | { id: "hash-oneway" } // one-way hashing (diagram)
  | { id: "avalanche" } // one char changes the whole hash (diagram)
  | { id: "cia-breaker" } // click an attack, see which of C/I/A it breaks
  | { id: "risk-equation" } // dial threat and vulnerability, watch risk move
  | { id: "control-timeline" } // place preventive/detective/corrective on an incident
  | { id: "defence-layers" } // peel back the layers an attacker must pass
  | { id: "mindset-flip" } // flip one system between attacker and defender eyes
  | { id: "packet-path"; mode?: "journey" | "eavesdrop" | "flood" } // a message hops across the network
  | { id: "network-spread"; mode?: "worm" | "lateral" } // an infection/attacker spreads machine to machine
  | { id: "injection"; mode?: "sql" | "xss" } // user input breaks out of data into command
  | { id: "phishing-redflags" } // click the tells in a fake email
  | { id: "public-key"; mode?: "exchange" | "sign" } // the key-pair idea, exchange or sign/verify
  | { id: "timeline-builder" } // order scattered events into the real sequence
  | { id: "ports-doors" } // open/close a host's doors, watch the attack surface change
  | { id: "attack-steps" } // step the kill chain, with the defender's chance at each stage
  | { id: "alert-funnel" } // millions of events down to the few real incidents
  | { id: "linux-tree" } // click a folder in the Linux file tree, see why a defender looks there
  | { id: "permission-bits" }; // toggle r/w/x, watch ls -l, the octal number and a plain sentence

/* A key term the learner can hover/tap for a plain-language meaning.
 * Definitions are written in-house (never copied from a dictionary). */
export interface GlossaryEntry {
  term: string;
  definition: string;
}

/* ---- SEE (real cases; sourced public record only) ---- */

export interface CaseCard {
  org: string;
  year: string;
  headline: string;
  whatHappened: string;
  theMissedMeasure: string;
  theCost: string;
  /* Which of the Cyber Essentials five controls would have helped.
   * Ties every case back to the same recurring scorecard. */
  control: "access-control" | "secure-configuration" | "patching" | "malware-protection" | "firewalls";
  source: string; // primary reference, verified at authoring time
  /* Optional brand colour for the company logo chip (its real brand
   * colour where known). Falls back to the tier accent. */
  brandColor?: string;
  /* Short, real "by the numbers" impact facts shown in the news clipping
   * (e.g. "$4.4M ransom paid", "147 million people exposed"). Public
   * record only, verified at authoring time. */
  impact?: string[];
  /* A real piece of press coverage, cited as a headline/outlet/date. We
   * never reproduce the article, only cite it. Verify at authoring time. */
  news?: { headline: string; outlet: string; date: string; url?: string };
}

/* ---- TRY ---- */

/* The play area is a bespoke per-lesson component the engine mounts.
 * It reports back when the learner has actually engaged with it, so the
 * engine can gate progress on doing, not just reading. */
/* A Try activity's score, when the lab can measure one. Completion-only labs
 * call onDidTry() with no argument; the scored engines pass their tally so the
 * player can nudge a learner below 80% to redo. */
export type TryScore = { correct: number; total: number };
export interface LabProps {
  onDidTry: (score?: TryScore) => void;
}
export type Lab = ComponentType<LabProps>;

export interface LabDef {
  title: string;
  /* One line shown above the lab (e.g. the zero-egress reassurance),
   * per-lesson so the engine stays content-agnostic. */
  intro?: string;
  /* Short nudges shown beside the lab to guide exploration. */
  prompts: string[];
  component: Lab;
}

/* ---- CHECK ---- */

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number; // index of the correct option
  /* Legacy single explanation, shown after answering when no per-option
   * reasons are supplied. Optional so migrated questions can drop it. */
  why?: string;
  /* Per-option explanations, parallel to `options` (one reason per option).
   * When present (and length matches options), the check reveals Ops-style:
   * a wrong pick shows why it is wrong and lets the learner try again, and
   * the correct pick reveals every option's reason. */
  reasons?: string[];
}

export interface ExplainBack {
  prompt: string;
  /* Revealed after the learner writes their own answer; a model of a strong
   * reply, never marked against their exact words. An array renders as the
   * bulleted "Points that a strong answer would include"; a plain string is
   * shown as prose (the older format, still supported). */
  modelAnswer: string | string[];
}

/* ---- the whole lesson ---- */

export const FIVE_CONTROLS: Record<CaseCard["control"], string> = {
  "firewalls": "Firewalls",
  "secure-configuration": "Secure configuration",
  "access-control": "Access control",
  "malware-protection": "Malware protection",
  "patching": "Security update management",
};

export type LessonPhase = "intro" | "learn" | "see" | "try" | "check" | "done";

export interface LessonManifest {
  id: string; // "week-01"
  weekLabel: string; // "Week 1"
  act: string; // "Act 1 - Foundations you can touch"
  title: string;
  role: string; // the real job role this connects to
  minutes: number;
  /* One-line promise, shown on the week-map topic card. Keep it short. */
  promise: string;
  /* A warm, direct introduction spoken to the learner ("In this lesson,
   * we'll ..."), shown prominently on the lesson intro. Falls back to
   * `promise` if absent. */
  brief?: string;
  learn: LearnCard[];
  /* Key terms the learner can hover/tap in the Learn text for a
   * plain-language meaning. */
  glossary?: GlossaryEntry[];
  /* Heading for the See phase (defaults to a generic line). */
  seeHeading?: string;
  cases: CaseCard[];
  lab: LabDef;
  check: { explain: ExplainBack; quiz: QuizQuestion[] };
  /* Wrap-up: the real project this lesson kicks off, plus takeaways. */
  wrap: {
    /* The "lesson complete" headline (defaults to a generic line). */
    headline?: string;
    takeaways: string[];
    project: { name: string; blurb: string };
    ethicsNote?: string; // CMA 1990 / responsible-use reminder where relevant
  };
}

/* A topic is a single Learn -> See -> Try -> Check lesson. A week groups
 * several of them; `LessonManifest` and `TopicManifest` are the same shape. */
export type TopicManifest = LessonManifest;

/* ---- a WEEK: a group of topics ----
 * Feedback: one lesson is too short to be a whole week. A week now bundles
 * ~5 focused topics (each a full lesson), so a week is a proper ~2 hours.
 * The week adds an overview "map" and a completion screen on top. */
export interface WeekManifest {
  id: string; // "week-01"
  weekLabel: string; // "Week 1"
  act: string; // "Act 1 - Foundations you can touch"
  title: string; // the week's theme, e.g. "Passwords & account security"
  /* One-line overview shown on the week map. */
  intro: string;
  /* Why this whole week matters (career framing). */
  role: string;
  /* What the learner can do once the week is finished. */
  outcomes: string[];
  /* Optional spoken module briefing + recap: a warm narrator reads a
   * plain-English "here's what you'll learn and why it matters" intro on the
   * module overview, and a "here's what you can now do" recap on the completion
   * screen. Just mp3 URLs under /public; optional per module, so modules
   * without audio are unaffected (the pilot pattern from Cyber Ops). */
  briefing?: { introAudio?: string; introBlurb?: string; outroAudio?: string; outroBlurb?: string };
  topics: TopicManifest[];
}

export const weekProgressKey = (id: string) => `pro:week:${id}`;

export interface WeekProgress {
  id: string;
  /* topic ids the learner has completed */
  doneTopics: string[];
}

/* ---- resume (localStorage for the prototype) ---- */

export const lessonCheckpointKey = (id: string) => `pro:lesson:${id}`;

export interface LessonCheckpoint {
  id: string;
  phase: LessonPhase;
  didTry: boolean;
  explainDraft: string;
  quizAnswers: (number | null)[];
  /* Wrong option indices tried per question (rich reveal mode). Optional so
   * older checkpoints still parse. */
  quizWrong?: number[][];
}
