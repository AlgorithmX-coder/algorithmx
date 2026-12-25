/* The Cyber Secured courses, as the client and the server both see them.
 * Data only: no Prisma here, so the player and the frame can import it.
 * A course is a product slug, a home path and the words the shared pages
 * need to read right for it. AI Cleared and AI Fluent are also seat-keyed
 * (CourseKey, below); Cyber Awareness is not — it is reached by Enrolment
 * on its Product row alone (owner correction, Cyber Secured build: seats
 * are one CYBER_SECURED seat per person, not a per-course Seat.course). */

export type CourseSlug = "ai-cleared" | "ai-fluent" | "cyber-awareness";

/* The seat-keyed courses only (Seat.course on Prisma's CourseKey enum).
 * Cyber Awareness has no value there yet, so it is deliberately excluded
 * from this type, from CourseDef.key and from corporateCourse/courseByKey:
 * widening those needs a Prisma migration, which is not this file's call. */
export type CourseKey = "AI_CLEARED" | "AI_FLUENT";

/* The courses with a certificate (CERT_COPY keys the words each one
 * carries). All three issue one on completion (owner, 2026-12-08: every
 * course gets a completion certificate): AXC for AI Cleared, AXF for AI
 * Fluent, AXW for Cyber Awareness. AI Cleared and AI Fluent paused issuing
 * from 2026-11-09 to 2026-12-08; the certificates issued before the pause
 * were never touched and still download for their holders. */
export type CertifiedCourseSlug = "ai-cleared" | "ai-fluent" | "cyber-awareness";

/* Narrow a database CourseKey (which also includes the consumer course
 * CYBER_PRO) to the two seat-keyed corporate courses. Seats and firm
 * enrolments are only ever corporate, so CYBER_PRO never reaches here;
 * this falls back to AI_CLEARED defensively rather than widening the
 * corporate types. */
export function corporateCourse(k: string): CourseKey {
  return k === "AI_FLUENT" ? "AI_FLUENT" : "AI_CLEARED";
}

export interface CourseDef {
  slug: CourseSlug;
  /* The Seat.course key this course claims through, for the two
   * seat-keyed courses. Absent for Cyber Awareness: it has no Seat.course
   * value, so nothing here ever feeds a Prisma `course` filter for it. */
  key?: CourseKey;
  /* "AI Cleared" */
  name: string;
  /* The header wordmark: "AI CLEARED" */
  brand: string;
  /* Where the course lives: "/ai-cleared". The page AT the base is the
   * course landing (owner, 2026-12-07); everything else is under it. */
  base: string;
  /* The course home, where a learner lands and every "Back to the
   * course" goes: "/ai-cleared/course". */
  home: string;
  /* Certificate serial prefix: AXC, AXF, or AXW for Cyber Awareness. */
  serialPrefix?: string;
  /* How many modules, and the number of the one that carries the final. */
  modules: number;
  finalModule: number;
  /* "about two hours, in eight short modules". The course home and its
   * side card work the length out from the module list instead
   * (courseLength.ts); courses.test.ts keeps this in step with it. */
  length: string;
  /* The verb the home page uses: "cleared" / "fluent" / "aware". */
  stateWord: string;
  /* What a completed learner is: "AI Cleared" / "AI Fluent" / "Cyber Aware". */
  doneName: string;
  /* One line on what the course is, for invites and the home page. */
  blurb: string;
  /* Whether this course issues a certificate on completion: true on every
   * course (owner, 2026-12-08). It issues once the server has recorded the
   * enrolment complete, and the course home and the final result screen
   * link to it. Turned off, a course issues nothing new, but a certificate
   * already issued still downloads for its holder. */
  certificate: boolean;
  /* Whether each desk practises in its own copy of the firm's tool, so the
   * course home shows that tool and offers the one-time desk change. False
   * on Cyber Awareness: every desk plays the same module (everyDesk), so
   * its home shows the reporting route instead and no desk change. */
  deskPractice: boolean;
  /* Whether the v2 player shows a small Theory / Interactive label in the
   * coach on each screen (app/corporate-v2/player/screenKind.ts). Opt-in:
   * on for AI Fluent only; absent means no label and the screen draws as
   * it always has. */
  screenLabels?: boolean;
}

export const COURSES: Record<CourseSlug, CourseDef> = {
  "ai-cleared": {
    slug: "ai-cleared",
    key: "AI_CLEARED",
    name: "AI Cleared",
    brand: "AI CLEARED",
    base: "/ai-cleared",
    home: "/ai-cleared/course",
    serialPrefix: "AXC",
    modules: 7,
    finalModule: 5,
    length: "about two hours, in seven short modules",
    stateWord: "cleared",
    doneName: "AI Cleared",
    blurb: "using AI tools safely at work: you practise inside a copy of the tool you already use, on invented data; every module you finish goes on your training record, and the finished course earns a certificate",
    certificate: true,
    deskPractice: true,
  },
  "ai-fluent": {
    slug: "ai-fluent",
    key: "AI_FLUENT",
    name: "AI Fluent",
    brand: "AI FLUENT",
    base: "/ai-fluent",
    home: "/ai-fluent/course",
    serialPrefix: "AXF",
    modules: 9,
    finalModule: 9,
    length: "about three hours, in nine twenty-minute modules",
    stateWord: "fluent",
    doneName: "AI Fluent",
    blurb: "getting real work out of AI tools: prompting that works, the five workflows, verification as a habit, and a real task on your own desk; you keep a personal prompt playbook; every module you finish goes on your training record, and the finished course earns a certificate",
    certificate: true,
    deskPractice: true,
    screenLabels: true,
  },
  "cyber-awareness": {
    slug: "cyber-awareness",
    name: "Cyber Awareness",
    brand: "CYBER AWARENESS",
    base: "/cyber-awareness",
    home: "/cyber-awareness/course",
    serialPrefix: "AXW",
    modules: 8,
    finalModule: 8,
    length: "about two hours, in eight short modules",
    stateWord: "aware",
    doneName: "Cyber Aware",
    blurb: "everyday cyber hygiene for every member of staff: spotting phishing, handling passwords and devices, and knowing when to ask; every module you finish goes on your training record, and the finished course earns a certificate",
    certificate: true,
    deskPractice: false,
  },
};


export function isCourseSlug(s: unknown): s is CourseSlug {
  return s === "ai-cleared" || s === "ai-fluent" || s === "cyber-awareness";
}

export function courseByKey(key: CourseKey): CourseDef {
  return key === "AI_FLUENT" ? COURSES["ai-fluent"] : COURSES["ai-cleared"];
}

/* A serial's course, from its prefix. Null when it is none of them. */
export function courseOfSerial(serial: string): CourseDef | null {
  const p = serial.trim().toUpperCase().slice(0, 3);
  return (Object.values(COURSES).find((c) => c.serialPrefix === p) ?? null) as CourseDef | null;
}
