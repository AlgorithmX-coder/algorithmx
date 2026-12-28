import { z } from "zod";

/* "Report a problem": the rules both sides share. No database and no
 * server-only imports, so the learner's panel and the API read the same
 * list of courses, choices and limits.
 *
 * What a report holds is decided here and nowhere else: a course, a place
 * on that course, one of five choices, a short note on the adult courses
 * only, and a handful of plain facts about the device. The children's
 * courses never take typed words at all (a child must not be able to type
 * something personal into a box that goes to us), and the server drops a
 * note for them even if one is sent. */

export const REPORT_COURSES = ["heroes", "explorers", "ops", "pro", "ai-cleared", "ai-fluent", "cyber-awareness", "desk-ready"] as const;
export type ReportCourse = (typeof REPORT_COURSES)[number];

/** The children's courses: choices only, no text box. */
export const CHILD_COURSES: readonly ReportCourse[] = ["heroes", "explorers", "ops"];

export function isChildCourse(course: ReportCourse): boolean {
  return CHILD_COURSES.includes(course);
}

/** What each course is called on the staff console and in the email. */
export const REPORT_COURSE_NAME: Record<ReportCourse, string> = {
  heroes: "Cyber Heroes",
  explorers: "Cyber Explorers",
  ops: "Cyber Ops",
  pro: "Cyber Pro",
  "ai-cleared": "AI Cleared",
  "ai-fluent": "AI Fluent",
  "cyber-awareness": "Cyber Awareness",
  "desk-ready": "Desk Ready",
};

export const REPORT_KINDS = ["NOT_WORKING", "CANNOT_SEE_OR_HEAR", "MISTAKE", "STUCK", "OTHER"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

/** The words on the five buttons, in the order they are shown. */
export const REPORT_KIND_LABEL: Record<ReportKind, string> = {
  NOT_WORKING: "Something is not working",
  CANNOT_SEE_OR_HEAR: "I cannot see or hear something",
  MISTAKE: "A mistake in the words or the answer",
  STUCK: "I am stuck and cannot carry on",
  OTHER: "Something else",
};

export const REPORT_STATUSES = ["NEW", "LOOKING", "FIXED", "NOT_A_PROBLEM"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  NEW: "New",
  LOOKING: "Looking into it",
  FIXED: "Fixed",
  NOT_A_PROBLEM: "Not a problem",
};

export const NOTE_MAX = 500;
export const PLACE_MAX = 160;
export const PATH_MAX = 300;
export const UA_MAX = 400;
export const STAFF_NOTE_MAX = 2000;

/* The words the learner sees. */
export const REPORT_COPY = {
  button: "Report a problem",
  /** The words on a narrow screen, where the whole name does not fit. */
  buttonShort: "Report",
  title: "Report a problem",
  intro: "Tell us what went wrong on this screen. We can see which screen you are on.",
  choose: "What went wrong?",
  pick: "Choose one of these first.",
  noteLabel: "Anything else we should know? (optional)",
  noteHint: "Please do not put passwords or private details here.",
  send: "Send",
  sending: "Sending",
  cancel: "Cancel",
  thanks: "Thank you. We have got it.",
  failed: "That did not send just now. Please try again.",
  limited: "You have sent a few reports already. Thank you, we are looking at them.",
} as const;

/* The query keys a course uses to say where the learner is. Anything else
 * in the address (a token, a code, a redirect) is dropped before it is
 * stored, on the device and again on the server. */
const POSITION_KEYS = new Set(["week", "screen", "boss", "module", "m", "topic", "t", "lesson", "step", "beat", "case", "stage", "phase", "unit", "at", "track"]);
const SAFE_VALUE = /^[A-Za-z0-9_.-]{1,40}$/;

/** The page's path plus only its position keys, or "/" for anything odd. */
export function cleanPath(raw: unknown): string {
  if (typeof raw !== "string" || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  let url: URL;
  try {
    url = new URL(raw, "https://x.invalid");
  } catch {
    return "/";
  }
  if (url.origin !== "https://x.invalid") return "/";
  const path = url.pathname.replace(/[^A-Za-z0-9/_.\-[\]]/g, "").slice(0, 200) || "/";
  const kept: string[] = [];
  url.searchParams.forEach((v, k) => {
    if (POSITION_KEYS.has(k) && SAFE_VALUE.test(v) && kept.length < 6) kept.push(`${k}=${v}`);
  });
  return (kept.length ? `${path}?${kept.join("&")}` : path).slice(0, PATH_MAX);
}

/** One line, no control characters, capped. */
export function cleanLine(raw: unknown, max: number): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/[\u0000-\u001f\u007f]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

/** A note keeps its line breaks (at most two in a row) but nothing else odd. */
export function cleanNote(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const s = raw
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, NOTE_MAX)
    .trim();
  return s || null;
}

/* The body the panel sends. Strict: an unknown key is a bad request, so
 * nothing beyond these fields can ride along into the row. */
export const ReportBody = z
  .object({
    course: z.enum(REPORT_COURSES),
    kind: z.enum(REPORT_KINDS),
    place: z.string().max(400),
    path: z.string().max(2000),
    note: z.string().max(NOTE_MAX * 2).nullable().optional(),
    device: z
      .object({
        w: z.number().int().min(0).max(20000).optional(),
        h: z.number().int().min(0).max(20000).optional(),
        dpr: z.number().min(0).max(16).optional(),
        lang: z.string().max(40).optional(),
        online: z.boolean().optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

export interface CleanReport {
  course: ReportCourse;
  kind: ReportKind;
  place: string;
  path: string;
  note: string | null;
  viewportW: number | null;
  viewportH: number | null;
  pixelRatio: number | null;
  language: string | null;
  online: boolean | null;
}

/** Validate and tidy a body. Null when it is not a report. A note on a
 *  children's course is dropped here, whatever was sent. */
export function parseReport(body: unknown): CleanReport | null {
  const p = ReportBody.safeParse(body);
  if (!p.success) return null;
  const d = p.data;
  const place = cleanLine(d.place, PLACE_MAX);
  if (!place) return null;
  const lang = cleanLine(d.device?.lang ?? "", 40);
  return {
    course: d.course,
    kind: d.kind,
    place,
    path: cleanPath(d.path),
    note: isChildCourse(d.course) ? null : cleanNote(d.note ?? null),
    viewportW: d.device?.w ?? null,
    viewportH: d.device?.h ?? null,
    pixelRatio: typeof d.device?.dpr === "number" ? Math.round(d.device.dpr * 100) / 100 : null,
    language: /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8}){0,3}$/.test(lang) ? lang : null,
    online: typeof d.device?.online === "boolean" ? d.device.online : null,
  };
}

/* ---- the device, in plain words, for staff ---- */

export function deviceName(ua: string): string {
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && /Mobile\//.test(ua))) return "iPad";
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? "Android phone" : "Android tablet";
  if (/CrOS/.test(ua)) return "Chromebook";
  if (/Windows/.test(ua)) return "Windows";
  if (/Macintosh|Mac OS X/.test(ua)) return "Mac";
  if (/Linux/.test(ua)) return "Linux";
  return "Unknown device";
}

export function browserName(ua: string): string {
  if (/Edg(e|A|iOS)?\//.test(ua)) return "Edge";
  if (/SamsungBrowser\//.test(ua)) return "Samsung Internet";
  if (/OPR\/|Opera/.test(ua)) return "Opera";
  if (/Firefox\/|FxiOS\//.test(ua)) return "Firefox";
  if (/CriOS\/|Chrome\//.test(ua)) return "Chrome";
  if (/Safari\//.test(ua)) return "Safari";
  return "Unknown browser";
}

/** "iPhone, Safari, 390 wide" (and ", offline" or a zoom note when they matter). */
export function deviceSummary(d: { userAgent: string | null; viewportW: number | null; pixelRatio?: number | null; online?: boolean | null }): string {
  const ua = d.userAgent ?? "";
  const parts = [deviceName(ua), browserName(ua)];
  if (d.viewportW) parts.push(`${d.viewportW} wide`);
  if (d.online === false) parts.push("offline");
  return parts.join(", ");
}

/** The first 7 characters of a commit, or a dash. */
export function shortBuild(id: string | null | undefined): string {
  return id ? id.slice(0, 7) : "-";
}

/** The email subject: "Problem reported: Cyber Pro, Module 6, topic 2". */
export function reportSubject(course: ReportCourse, place: string): string {
  return cleanLine(`Problem reported: ${REPORT_COURSE_NAME[course]}, ${place}`, 160);
}
