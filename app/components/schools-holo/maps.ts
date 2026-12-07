import { CURRICULUM, STRAND_COLOUR } from "@/app/schools/curriculum";
import type { Course } from "./courses";

/* The data behind the two built-in product screens on /schools (owner
 * 2026-12-07: both redesigned to look like the platform, per course).
 *
 * MAPS: the curriculum map. Heroes and Explorers rows are the Education for
 * a Connected World mapping (app/schools/curriculum.ts). Ops rows are real
 * module titles and phases (app/operators/range/curriculum.ts). Pro rows are
 * real module titles and their framework tags (app/pro/CourseHub.tsx).
 *
 * CONSOLES: the teacher class review for the courses with no real teacher
 * capture yet (Ops, Pro). The pupils' numbers drive the counts and bars. */

export type MapRow = { k: string; title: string; tag: string; out: string };

export type CourseMap = {
  eyebrow: string;
  columns: [string, string, string];
  rows: MapRow[];
  /** The full set the tags come from; the ones a row uses light up. */
  all: string[];
  colour: Record<string, string>;
  /** "<lit> <unit>", e.g. "5 of 8 strands covered in these six lessons". */
  legend: (lit: number, total: number) => string;
  caption: string;
};

const fromCurriculum = (phase: "primary" | "secondary"): MapRow[] =>
  CURRICULUM[phase].map((r) => ({ k: r.lesson, title: r.title, tag: r.strand, out: r.computing }));

const STRANDS = Object.keys(STRAND_COLOUR);

/* brighter takes of the strand colours, for the dark map */
const STRAND_GLOW: Record<string, string> = {
  "Privacy and security": "#22d3ee",
  "Online relationships": "#a78bfa",
  "Managing online information": "#fbbf24",
  "Online bullying": "#f472b6",
  "Health, wellbeing and lifestyle": "#34d399",
  "Online reputation": "#fb923c",
  "Self-image and identity": "#38bdf8",
  "Copyright and ownership": "#cbd5e1",
};

const OPS_PHASES: Record<string, string> = {
  Foundations: "#22d3ee",
  "Web Exploitation": "#f472b6",
  "Data & Systems": "#34d399",
  "Role Flip": "#fbbf24",
  Capstone: "#fb923c",
  "AI Frontier": "#a78bfa",
};

const PRO_FRAMEWORKS: Record<string, string> = {
  "Security+": "#fb923c",
  "OWASP Top 10": "#f472b6",
  "Cyber Essentials": "#34d399",
  "MITRE ATT&CK": "#f87171",
  "NIST 800-61": "#38bdf8",
  "Linux+ basics": "#fbbf24",
};

const ecw = (lit: number, total: number) => `${lit} of the ${total} Education for a Connected World strands in these six lessons`;

export const MAPS: Record<Course, CourseMap> = {
  heroes: {
    eyebrow: "Cyber Heroes · Weeks 1 to 6 of 20",
    columns: ["Lesson", "Education for a Connected World", "Computing"],
    rows: fromCurriculum("primary"),
    all: STRANDS,
    colour: STRAND_GLOW,
    legend: ecw,
    caption: "One row per lesson, so the computing lead can evidence coverage in minutes.",
  },
  explorers: {
    eyebrow: "Cyber Explorers · Cases 1 to 6 of 20",
    columns: ["Case", "Education for a Connected World", "Computing"],
    rows: fromCurriculum("secondary"),
    all: STRANDS,
    colour: STRAND_GLOW,
    legend: ecw,
    caption: "One row per case, so the computing lead can evidence coverage in minutes.",
  },
  ops: {
    eyebrow: "Cyber Ops · 6 of 20 modules",
    columns: ["Module", "Phase", "Skill evidenced"],
    rows: [
      { k: "M01", title: "Rules of Engagement", tag: "Foundations", out: "Work inside a written scope and the law" },
      { k: "M05", title: "Injection", tag: "Web Exploitation", out: "Find an injection flaw and write the fix" },
      { k: "M09", title: "Passwords & Hashes", tag: "Data & Systems", out: "Tell weak password storage from strong" },
      { k: "M12", title: "Incident Response", tag: "Role Flip", out: "Triage alerts and contain a live incident" },
      { k: "M15", title: "Full Engagement, Part 1", tag: "Capstone", out: "Run an engagement from scope to report" },
      { k: "M17", title: "Prompt Injection", tag: "AI Frontier", out: "Test an AI assistant for prompt injection" },
    ],
    all: Object.keys(OPS_PHASES),
    colour: OPS_PHASES,
    legend: (_lit, total) => `20 modules across ${total} phases, one shown from each`,
    caption: "Every module sits in one of six phases and ends in a filed finding, so progress is evidenced as it happens.",
  },
  pro: {
    eyebrow: "Cyber Pro · 6 of 22 modules",
    columns: ["Module", "Framework", "Outcome"],
    rows: [
      { k: "M01", title: "What security actually means", tag: "Security+", out: "The CIA triad, risk and thinking like a defender" },
      { k: "M09", title: "Web attacks & the OWASP Top 10", tag: "OWASP Top 10", out: "Run a real SQL injection, then close it" },
      { k: "M12", title: "Hardening & secure configuration", tag: "Cyber Essentials", out: "Apply the five controls as a checklist" },
      { k: "M15", title: "Detection & threat intelligence", tag: "MITRE ATT&CK", out: "Map an attack to known techniques" },
      { k: "M16", title: "Incident response & forensics", tag: "NIST 800-61", out: "Contain, investigate and recover" },
      { k: "M22", title: "Linux, the defender's command line", tag: "Linux+ basics", out: "From a first command to a hardened server" },
    ],
    all: Object.keys(PRO_FRAMEWORKS),
    colour: PRO_FRAMEWORKS,
    legend: () => "22 modules, each tagged to the industry framework it draws on",
    caption: "Every module is tagged to the industry framework it draws on, from Security+ to MITRE ATT&CK.",
  },
};

export type ConsoleData = {
  place: string;
  cls: string;
  course: string;
  unit: string;
  unitN: number;
  unitOf: number;
  accent: string;
  pupils: ReadonlyArray<readonly [string, number]>;
  missed: { q: string; n: number; why: string };
  caption: string;
};

export const CONSOLES: Partial<Record<Course, ConsoleData>> = {
  ops: {
    place: "Riverside Academy",
    cls: "11C",
    course: "Cyber Ops",
    unit: "Module 5: Injection",
    unitN: 5,
    unitOf: 20,
    accent: "#8b7bff",
    pupils: [
      ["Aisha", 100], ["Callum", 100], ["Daniel", 66], ["Esme", 100], ["Femi", 100],
      ["Grace", 33], ["Harry", 100], ["Imogen", 83], ["Jack", 100], ["Kai", 0],
    ],
    missed: { q: "Which input reaches the database unescaped?", n: 4, why: "Most tested the search box. The flaw was in the login form." },
    caption: "Who has finished, who needs a nudge and what the class found hard, on one screen for the class teacher.",
  },
  pro: {
    place: "Northgate College",
    cls: "Level 3 Cyber",
    course: "Cyber Pro",
    unit: "Module 9: Web attacks & the OWASP Top 10",
    unitN: 9,
    unitOf: 22,
    accent: "#ff7a3d",
    pupils: [
      ["Amir", 100], ["Bea", 100], ["Connor", 83], ["Dana", 100], ["Elif", 50],
      ["Finn", 100], ["Gita", 100], ["Hugo", 16], ["Isla", 100], ["Jonah", 66],
    ],
    missed: { q: "Which request carries the injection?", n: 3, why: "Most picked the longest address. The tell was the quote in the id." },
    caption: "Who has finished, who needs a nudge and what the group found hard, on one screen for the tutor.",
  },
};
