import type { LockupId } from "@/app/components/CourseLockup";
import type { Phase } from "@/app/schools/phases";

/* The course picker on /schools (owner 2026-12-07): ONE card with a Primary /
 * Secondary / College and university switch and all four courses in it, every
 * one live. Picking a course takes the visitor straight down to that course's
 * real screens. */

export type Course = "heroes" | "explorers" | "ops" | "pro";

/** The switch positions. Owner 2026-12-07: primary is Heroes; secondary is
 *  Explorers and Ops; college and university is Ops and Pro. The same three
 *  stages are set on a school's licence and decide where its places can go. */
export type Stage = Phase | "college";

export const STAGES: Record<Stage, { label: string; years: string; ages: string; accent: string }> = {
  primary: { label: "Primary", years: "Up to Year 6 (Grade 5)", ages: "Ages 6 to 11", accent: "#8a5400" },
  secondary: { label: "Secondary", years: "Years 7 to 11 (Grades 6 to 10)", ages: "Ages 11 to 16", accent: "#0a7085" },
  college: { label: "College and university", years: "Year 12 and above (Grade 11+)", ages: "Ages 16+", accent: "#a63a08" },
};

export const STAGE_ORDER: Stage[] = ["primary", "secondary", "college"];

export const isStage = (v: unknown): v is Stage => v === "primary" || v === "secondary" || v === "college";

export type CourseCard = {
  id: Course;
  lockup: LockupId;
  name: string;
  years: string;
  ages: string;
  accent: string;
  note: string;
  /** Which phase switch position lights this course up. */
  phases: Stage[];
  art: { src: string; alt: string; position: string };
  frameUrl: string;
};

export const COURSES: Record<Course, CourseCard> = {
  heroes: {
    id: "heroes",
    lockup: "heroes",
    name: "Cyber Heroes",
    years: "Years 2 to 4 (Grades 1 to 3)",
    ages: "Ages 6 to 9",
    accent: "#c27a12",
    note: "20 animated lessons with Adam and Layla. Passwords, scams, kind messages and safe habits.",
    phases: ["primary"],
    art: { src: "/characters/cyberheroes-card.jpg", alt: "Adam and Layla, the Cyber Heroes", position: "70% 38%" },
    frameUrl: "algorithmx.io/lesson/1",
  },
  explorers: {
    id: "explorers",
    lockup: "explorers",
    name: "Cyber Explorers",
    years: "Years 5 to 9 (Grades 4 to 8)",
    ages: "Ages 10 to 13",
    accent: "#0a8fb0",
    note: "20 story missions with WREN, a voice-acted handler, across a signal room, a phone, a control console and a war room.",
    phases: ["secondary"],
    art: { src: "/explorers/scenes/explorers-card-v4.jpg", alt: "A Cyber Explorers mission scene", position: "68% 40%" },
    frameUrl: "algorithmx.io/explorers",
  },
  ops: {
    id: "ops",
    lockup: "ops",
    name: "Cyber Ops",
    years: "Years 10 to 13 (Grades 9 to 12)",
    ages: "Ages 14 to 17",
    accent: "#6a4cf0",
    note: "Hands-on defence in a sealed cyber range for the GCSE and A level years.",
    phases: ["secondary", "college"],
    art: { src: "/operators/cyberops-card-v2.jpg", alt: "A teenager at a wall of glowing security screens", position: "70% 40%" },
    frameUrl: "algorithmx.io/ops",
  },
  pro: {
    id: "pro",
    lockup: "pro",
    name: "Cyber Pro",
    years: "College and university",
    ages: "Ages 18+",
    accent: "#a63a08",
    note: "22 career modules from first principles to a job-ready portfolio, with hands-on labs and a Linux terminal.",
    phases: ["college"],
    art: { src: "/characters/cyberpro-card.jpg", alt: "A security analyst at work", position: "62% 42%" },
    frameUrl: "algorithmx.io/pro",
  },
};

export const COURSE_ORDER: Course[] = ["heroes", "explorers", "ops", "pro"];

export const isCourse = (v: unknown): v is Course => v === "heroes" || v === "explorers" || v === "ops" || v === "pro";

/** The stage a course puts the page in: Ops spans two, so it keeps whichever is on. */
export const phaseFor = (c: Course, current: Stage): Stage =>
  COURSES[c].phases.includes(current) ? current : COURSES[c].phases[0];

/** The course the page shows when the phase switch moves and the current course is not in it. */
export const firstCourse = (p: Stage): Course => COURSE_ORDER.find((c) => COURSES[c].phases.includes(p)) ?? "heroes";
