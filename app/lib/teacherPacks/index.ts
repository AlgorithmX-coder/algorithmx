/* Teacher packs: one printable lesson plan per Cyber Heroes week and per
 * Cyber Explorers case, served to signed-in staff of a school that runs the
 * course (see app/lib/teacherPackAccess.ts).
 *
 * A pack is one or two documents. The teacher pack runs the lesson; a pack
 * may also carry a resource pack (worksheet, group activity, answers), the
 * printed extra work for schools and educational organisations. Both are
 * served from the same page behind the same check.
 *
 * Pure data and no HTML, so the class page can list the packs without
 * pulling a megabyte of pack into its bundle. Each document is loaded only
 * when it is asked for.
 *
 * To add a pack: write its finished HTML, run
 *   node scripts/teacher-pack-module.mjs <pack.html> <heroes|explorers> <n> [resources]
 * and add one line to PACKS below. The class page panel, the pack page and
 * the printable documents all follow this list. */

/** The two teacher-led courses, as they appear in a pack address. */
export const PACK_COURSES = ["heroes", "explorers"] as const;
export type PackCourse = (typeof PACK_COURSES)[number];

/** The catalogue slug each pack course belongs to (Product.slug). */
export const PACK_COURSE_SLUG: Record<PackCourse, string> = {
  heroes: "cyber-heroes",
  explorers: "cyberexplorers",
};

/** Which of a pack's documents: the lesson plan, or the printed extra work. */
export type PackDoc = "teacher" | "resources";

export interface PackDocument {
  /** A4 pages when printed. */
  pages: number;
  load: () => Promise<string>;
}

export interface TeacherPack extends PackDocument {
  course: PackCourse;
  /** The week (Cyber Heroes) or case (Cyber Explorers) it teaches. */
  n: number;
  /** As the teacher sees it: "Week 1: Passwords, The Secret Code". */
  title: string;
  /** One line, under the title. */
  summary: string;
  /** The resource pack, when the lesson has one. */
  resources?: PackDocument;
}

const SUMMARY_WITH_RESOURCES = "A 1-hour lesson plan, plus a resource pack of worksheets and a group activity for extra time.";

export const PACKS: readonly TeacherPack[] = [
  {
    course: "heroes", n: 1, title: "Week 1: Passwords, The Secret Code", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-01").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-01-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 2, title: "Week 2: Private Info, Guard Your Secrets", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-02").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-02-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 3, title: "Week 3: Stranger Danger, Friend or Foe?", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-03").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-03-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 4, title: "Week 4: Scams and Tricks, Real or Fake?", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-04").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-04-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 5, title: "Week 5: Cyberbullying, Words Have Power", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-05").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-05-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 6, title: "Week 6: Gaming Safety, Defend Your Game Zone", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-06").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-06-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 7, title: "Week 7: In-Game Spending, The Gem Bucks Trap", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-07").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-07-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 8, title: "Week 8: Photos & Videos, Think Before You Share", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-08").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-08-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 9, title: "Week 9: Apps & Downloads, Spot the Fakes", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-09").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-09-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 10, title: "Week 10: Videos & Channels, Escape the Rabbit Hole", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-10").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-10-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 11, title: "Week 11: Something Wrong? Emergency Protocol", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-11").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-11-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 12, title: "Week 12: Digital Footprint, Tracks in the Snow", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-12").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-12-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 13, title: "Week 13: Screen Time, Balance Your Power", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-13").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-13-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 14, title: "Week 14: Smart Devices, Who's Listening?", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-14").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-14-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 15, title: "Week 15: AI & Chatbots, Robot or Real?", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-15").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-15-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 16, title: "Week 16: QR Codes & Links, Don't Take the Bait", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-16").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-16-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 17, title: "Week 17: Social Media, The Profile Shield", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-17").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-17-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 18, title: "Week 18: Sharing Devices, Lock Before You Leave", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-18").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-18-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 19, title: "Week 19: Protecting Family, Family Firewall", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-19").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-19-resources").then((m) => m.default) },
  },
  {
    course: "heroes", n: 20, title: "Week 20: Graduation Day, The Final Mission", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/heroes-20").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/heroes-20-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 1, title: "Case 001: Phishing", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-01").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-01-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 2, title: "Case 002: Too Good To Be True", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-02").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-02-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 3, title: "Case 003: The Guessing Game", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-03").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-03-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 4, title: "Case 004: The Puzzle You Posted", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-04").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-04-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 5, title: "Case 005: Signal Storm", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-05").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-05-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 6, title: "Case 006: Social Engineering", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-06").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-06-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 7, title: "Case 007: Account Takeover", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-07").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-07-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 8, title: "Case 008: Catfish", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-08").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-08-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 9, title: "Case 009: The Long Con", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-09").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-09-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 10, title: "Case 010: Vishing", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-10").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-10-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 11, title: "Case 011: Two-Factor, The Master Key", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-11").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-11-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 12, title: "Case 012: Man in the Middle, Unreadable", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-12").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-12-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 13, title: "Case 013: Backdoors", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-13").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-13-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 14, title: "Case 014: Trojan, The Update Trap", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-14").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-14-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 15, title: "Case 015: Spoofing, The Real Site", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-15").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-15-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 16, title: "Case 016: Data Brokers", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-16").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-16-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 17, title: "Case 017: Deepfake", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-17").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-17-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 18, title: "Case 018: Black Hat", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-18").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-18-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 19, title: "Case 019: Attack Chain", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-19").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-19-resources").then((m) => m.default) },
  },
  {
    course: "explorers", n: 20, title: "Case 020: Signal Zero", summary: SUMMARY_WITH_RESOURCES, pages: 4,
    load: () => import("./content/explorers-20").then((m) => m.default),
    resources: { pages: 6, load: () => import("./content/explorers-20-resources").then((m) => m.default) },
  },
];

export function isPackCourse(v: unknown): v is PackCourse {
  return typeof v === "string" && (PACK_COURSES as readonly string[]).includes(v);
}

/** The pack course for a catalogue slug, or null for a course with no packs. */
export function packCourseFor(courseSlug: string): PackCourse | null {
  return PACK_COURSES.find((c) => PACK_COURSE_SLUG[c] === courseSlug) ?? null;
}

/** The packs that exist for a course, in lesson order. */
export function packsFor(course: PackCourse): TeacherPack[] {
  return PACKS.filter((p) => p.course === course).sort((a, b) => a.n - b.n);
}

/** One pack from the address parts, or null. Only plain whole numbers match. */
export function findPack(course: string, n: string): TeacherPack | null {
  if (!isPackCourse(course) || !/^[1-9]\d{0,1}$/.test(n)) return null;
  return PACKS.find((p) => p.course === course && p.n === Number(n)) ?? null;
}

/** The course's name for a teacher: "Cyber Heroes". */
export const PACK_COURSE_NAME: Record<PackCourse, string> = {
  heroes: "Cyber Heroes",
  explorers: "Cyber Explorers",
};

export function packHref(p: Pick<TeacherPack, "course" | "n">): string {
  return `/schools/packs/${p.course}/${p.n}`;
}

/** The document behind an address's ?doc= value: the teacher pack unless it says resources. */
export function packDocFrom(v: unknown): PackDoc {
  return v === "resources" ? "resources" : "teacher";
}

/** One of a pack's documents, or null when the pack has no resource pack. */
export function packDocument(p: TeacherPack, doc: PackDoc): PackDocument | null {
  return doc === "resources" ? (p.resources ?? null) : p;
}

/** A pack's document on its own, as printed. */
export function packDocumentHref(p: Pick<TeacherPack, "course" | "n">, doc: PackDoc = "teacher"): string {
  return `${packHref(p)}/document${doc === "resources" ? "?doc=resources" : ""}`;
}
