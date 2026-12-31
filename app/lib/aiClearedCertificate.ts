import { randomBytes } from "crypto";
import { prisma } from "@/app/lib/prisma";
import { holdsCourse } from "@/app/lib/courseHolder";
import { sendEmail } from "@/app/lib/resend";
import { COURSES, isCourseSlug, type CertifiedCourseSlug } from "@/app/ai-cleared/engine/courses";
import type { CertificateSheet } from "@/app/lib/nightCertificate";
import { certificateEditionOf, passedForCertificate } from "@/app/ai-fluent/library/editions";
import { FINISH_MODULE, isChoosable } from "@/app/ai-fluent/library/catalogue";
import { MODULE_LIST } from "@/app/ai-cleared/manifests";
import { FLUENT_MODULE_LIST } from "@/app/ai-fluent/manifests";

/* Certificates for the firm courses: one per enrolment once the course is
 * complete, valid for 12 months (owner decision 2026-09-28), each with a
 * serial: AXC for AI Cleared, AXF for AI Fluent, AXW for Cyber Awareness.
 * Every course issues one (owner, 2026-12-08); AI Cleared and AI Fluent
 * paused from 2026-11-09 to 2026-12-08, and nothing here ever deletes a
 * Certificate row, so the ones issued before the pause kept working. The
 * paper itself is the shared template, certificateSheet.ts. Never import
 * from a client component. */

export const CERTIFICATE_MONTHS = 12;

/* AXC-XXXX-XXXX: unambiguous letters and digits, no vowels, so it reads
 * aloud cleanly over the phone. */
const ALPHABET = "BCDFGHJKLMNPQRSTVWXZ23456789";
export function makeSerial(prefix = "AXC"): string {
  const bytes = randomBytes(8);
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[bytes[i] % ALPHABET.length];
  return `${prefix}-${s.slice(0, 4)}-${s.slice(4)}`;
}

/* What each certificate says, on screen and in the PDF. `summary` follows
 * "has completed <course>" on the paper; `length` is the course's study
 * time; `fine` is the first line of the fine print. */
export interface CertCopy {
  tagline: string;
  completed: string;
  pdfBody: string;
  summary: string;
  length: string;
  fine: string;
  chips: string[];
  chipColours: string[];
  /** How many modules this certificate's holder passed, and out of how
   *  many; `of` is null on AI Fluent edition 2, where the learner chooses
   *  how many to take (modulesFact). */
  modules: { passed: number; of: number | null };
  /** AI Fluent edition 2 past what the paper holds: every module passed, in
   *  catalogue order, listed beside the certificate and on the PDF's second page. */
  listed?: string[];
}

/** The "Modules" fact: "7 of 7", or on AI Fluent edition 2 "10 passed". */
export function modulesFact(copy: Pick<CertCopy, "modules">): string {
  const { passed, of } = copy.modules;
  return of == null ? `${passed} passed` : `${passed} of ${of}`;
}
export const CERT_COPY: Record<CertifiedCourseSlug, CertCopy> = {
  "ai-cleared": {
    tagline: "Safe and effective AI use for staff",
    /* No count of modules: the same line is true for five and for seven. */
    completed: "has completed AI Cleared, the modules on safe and effective AI use, and passed the final assessment.",
    pdfBody: "has completed AI Cleared: the modules on what happens to what you type, the paste test, getting the answer without the data, trust but verify, AI that acts for you, AI in meetings and fake voices and faces, and shadow AI, and passed the final assessment.",
    summary: "The modules on what happens to what you type, the paste test, getting the answer without the data, trust but verify, AI that acts for you, AI in meetings and fake voices and faces, and shadow AI, and the final assessment passed.",
    length: "2 hours",
    fine: "Content reviewed quarterly and within weeks of a major change to any tool. Renewal is on the refreshed content.",
    chips: ["PUBLIC", "INTERNAL", "CONFIDENTIAL", "RESTRICTED"],
    chipColours: ["#4f8fa6", "#0a7085", "#8a5400", "#a63a08"],
    /* every module of today's list (clearedEdition decides it was done) */
    modules: { passed: MODULE_LIST.length, of: MODULE_LIST.length },
  },
  "ai-fluent": {
    tagline: "Getting real work out of AI, for staff who hold AI Cleared",
    completed: "has completed AI Fluent, the nine modules on prompting, the five workflows, verification and a real task on their own desk, and passed the final assessment.",
    pdfBody: "has completed AI Fluent: the nine modules on the loop, saying what you want, fixing the prompt not the output, summarising, drafting, analysing, researching, verifying and automating, and a real task on their own desk, and passed the final assessment.",
    summary: "The nine modules on prompting, the five workflows of summarising, drafting, analysing, researching and automating, verification, and a real task on their own desk, and the final assessment passed.",
    length: "3 hours",
    fine: "Content reviewed quarterly and within weeks of a major change to any tool. Renewal is on the refreshed content.",
    chips: ["SUMMARISE", "DRAFT", "ANALYSE", "RESEARCH", "AUTOMATE"],
    chipColours: ["#4b3fc0", "#4b3fc0", "#4b3fc0", "#4b3fc0", "#4b3fc0"],
    /* edition 1: the nine-module course, every module passed */
    modules: { passed: FLUENT_MODULE_LIST.length, of: FLUENT_MODULE_LIST.length },
  },
  "cyber-awareness": {
    tagline: "Everyday cyber security for every member of staff",
    completed: "has completed Cyber Awareness, the eight modules on everyday cyber security at work, from spotting phishing to reporting what goes wrong.",
    pdfBody: "has completed Cyber Awareness: the eight modules on the human firewall, phishing and social engineering, passwords and MFA, malware and devices, data handling, invoice fraud, AI-powered scams and deepfakes, and reporting it.",
    summary: "The eight modules on the human firewall, phishing and social engineering, passwords and MFA, malware and devices, data handling, invoice fraud, AI-powered scams and deepfakes, and reporting it, each one passed.",
    length: "2 hours",
    fine: "Content reviewed quarterly and within weeks of a major change in the threats it covers. Renewal is on the refreshed content.",
    chips: ["PHISHING", "PASSWORDS", "DEVICES", "DATA", "FRAUD", "DEEPFAKES", "REPORTING"],
    chipColours: ["#a5117f", "#a5117f", "#a5117f", "#a5117f", "#a5117f", "#a5117f", "#a5117f"],
    modules: { passed: COURSES["cyber-awareness"].modules, of: COURSES["cyber-awareness"].modules },
  },
};

/* "3 hours", "2 hours 35 minutes", "50 minutes" */
export function studyTime(min: number): string {
  const m = Math.max(0, Math.round(min));
  const h = Math.floor(m / 60);
  const r = m % 60;
  const hours = h ? `${h} hour${h === 1 ? "" : "s"}` : "";
  const mins = r ? `${r} minute${r === 1 ? "" : "s"}` : "";
  return [hours, mins].filter(Boolean).join(" ") || "0 minutes";
}

/* The paper's summary has room for about three lines; past this many
 * characters the chosen modules are cut short with "and N more". */
export const LIBRARY_SUMMARY_MAX = 300;

/* The most module titles the paper names in its sentence. Past this, or
 * when the PDF's summary has to be cut short, the paper gives the count and
 * the full set is listed beside it (CertCopy.listed). */
export const CERT_INLINE_MAX = 12;

/* AI Fluent edition 2, the module library: the certificate names every
 * module the learner passed and their minutes together. Edition 1 keeps
 * CERT_COPY["ai-fluent"] word for word. */
export function fluentLibraryCertCopy(passed: readonly number[]): CertCopy {
  const { modules, minutes } = passedForCertificate(passed);
  const chosen = modules.filter((m) => isChoosable(m.n));
  const core = modules.filter((m) => !isChoosable(m.n) && m.n !== FINISH_MODULE);
  const fin = modules.find((m) => m.n === FINISH_MODULE);
  /* the finish's title inside a sentence: "your own job" */
  const finIn = fin ? `${fin.title.charAt(0).toLowerCase()}${fin.title.slice(1)}, ` : "";
  const every = modules.map((m) => m.title).join("; ");
  const lead = `The ${core.length === 5 ? "five" : core.length} core modules, ${finIn}the final assessment, and ${chosen.length} chosen for their work: `;
  let list = "";
  let cut = false;
  for (let i = 0; i < chosen.length; i++) {
    const rest = chosen.length - i - 1;
    const next = `${list ? `${list}; ` : ""}${chosen[i].title}`;
    const tail = rest ? `; and ${rest} more.` : ".";
    if ((lead + next + tail).length > LIBRARY_SUMMARY_MAX && list) {
      list = `${list}; and ${chosen.length - i} more`;
      cut = true;
      break;
    }
    list = next;
  }
  const over = cut || modules.length > CERT_INLINE_MAX;
  const counted = `the ${core.length === 5 ? "five" : core.length} core modules, ${finIn}and ${chosen.length} chosen for their work`;
  const summary = over ? `${counted.charAt(0).toUpperCase()}${counted.slice(1)}, with the final assessment. Every module is listed on the next page.` : `${lead}${list}.`;
  /* "1 SKILL", "2 SKILLS"; CORE is the same either way. The finish is
     its own chip, with no count: "5 CORE · 3 SKILLS · 1 JOB · FINISH". */
  const groups = [
    { one: "CORE", many: "CORE", count: core.length },
    { one: "SKILL", many: "SKILLS", count: chosen.filter((m) => m.n < 300).length },
    { one: "JOB", many: "JOBS", count: chosen.filter((m) => m.n >= 300).length },
  ].filter((g) => g.count > 0);
  return {
    ...CERT_COPY["ai-fluent"],
    completed: over ? `has completed AI Fluent and passed ${modules.length} modules: ${counted}. Every module is listed with this certificate.` : `has completed AI Fluent and passed ${modules.length} modules: ${every}.`,
    pdfBody: over ? `has completed AI Fluent and passed ${modules.length} modules: ${counted}. Every module is listed on the next page.` : `has completed AI Fluent and passed ${modules.length} modules: ${every}.`,
    ...(over ? { listed: modules.map((m) => m.title) } : {}),
    summary,
    length: studyTime(minutes),
    /* the core, the modules they chose and the finish: every one passed by
       the completion date (certCopyFor filters by it) */
    modules: { passed: modules.length, of: null },
    chips: [...groups.map((g) => `${g.count} ${g.count === 1 ? g.one : g.many}`), ...(fin ? ["FINISH"] : [])],
    chipColours: [...groups.map(() => "#4b3fc0"), ...(fin ? ["#4b3fc0"] : [])],
  };
}

/* AI Cleared grew from five modules to seven in December 2026. A certificate
 * says what was done by the day it records, the completion date printed on
 * it: the seven topics and "2 hours" when every module of today's list had
 * been finished by then, otherwise the five-module wording it has always
 * had, word for word, with "1.5 hours". So a learner who finished the five
 * keeps exactly what their certificate said, even after taking Modules 6
 * and 7, and their date, serial and score never change (the Certificate row
 * is made once). The screen, the PDF and the staff lookup all decide it
 * here, in clearedEdition.
 *
 * The module dates and the completion stamp are separate clock readings.
 * The stamp is written after the module rows it reads (saveScreen, then
 * completeIfFinished, app/lib/aiCleared.ts), but two requests on two
 * servers may read slightly different clocks, so a module finished up to
 * EDITION_GRACE_MS after the stamp still counts. Nobody can finish Modules 6
 * and 7 within minutes of a completion stamped before they existed. */
export const CLEARED_FIVE: CertCopy = {
  ...CERT_COPY["ai-cleared"],
  pdfBody: "has completed AI Cleared: the modules on what happens to what you type, the paste test, getting the answer without the data, trust but verify, and shadow AI, and passed the final assessment.",
  summary: "The modules on what happens to what you type, the paste test, getting the answer without the data, trust but verify, and shadow AI, and the final assessment passed.",
  length: "1.5 hours",
  modules: { passed: 5, of: 5 },
};

/* How many modules the five-module wording covers. */
export const CLEARED_FIVE_MODULES = CLEARED_FIVE.modules.passed;

export const EDITION_GRACE_MS = 10 * 60 * 1000;

export type ClearedEdition = "five" | "seven";

/** Which wording an AI Cleared certificate carries: "seven" when every
 *  module in today's list was finished by the completion date (or, on a
 *  certificate made before that date was recorded, its issue date). */
export function clearedEdition(args: { completedAt: Date | null; issuedAt: Date; modules: readonly { module: number; completedAt: Date | null }[] }): ClearedEdition {
  const limit = (args.completedAt ?? args.issuedAt).getTime() + EDITION_GRACE_MS;
  const doneAt = new Map(args.modules.filter((m) => m.completedAt).map((m) => [m.module, (m.completedAt as Date).getTime()]));
  return MODULE_LIST.every((m) => (doneAt.get(m.n) ?? Infinity) <= limit) ? "seven" : "five";
}

/* The words for one enrolment's certificate. Each course keeps to its own
 * rule, and no rule reaches another course:
 *  - AI Fluent edition 2 (the module library) lists what was passed when
 *    the course was completed; a module first passed after that never
 *    changes it (fluentLibraryCertCopy).
 *  - AI Cleared says seven topics and "2 hours" or five and "1.5 hours"
 *    by what was done by the completion date (clearedEdition).
 *  - Everything else, AI Fluent edition 1 included, the course's own words.
 *    So is AI Fluent edition 3 (moved to the library after finishing the
 *    nine): its certificate keeps the nine's words (certificateEditionOf).
 * A certificate read with no date at all is read as of now. */
export function certCopyFor(course: CertifiedCourseSlug, args: { edition?: number | null; completedAt?: Date | null; issuedAt?: Date; modules: readonly { module: number; completedAt: Date | null }[] }): CertCopy {
  if (course === "ai-fluent") {
    if (certificateEditionOf(args.edition) !== 2) return CERT_COPY["ai-fluent"];
    const by = args.completedAt?.getTime();
    return fluentLibraryCertCopy(args.modules.filter((m) => m.completedAt && (by == null || m.completedAt.getTime() <= by)).map((m) => m.module));
  }
  if (course === "ai-cleared") {
    const issuedAt = args.issuedAt ?? args.completedAt ?? new Date();
    return clearedEdition({ completedAt: args.completedAt ?? null, issuedAt, modules: args.modules }) === "seven" ? CERT_COPY["ai-cleared"] : CLEARED_FIVE;
  }
  return CERT_COPY[course];
}

/** The certificate for a company course, on paper and on screen (both
 *  draw this sheet: certificateSheet.ts, NightCertificate.tsx). The date
 *  is the day the course was completed; a certificate made before that was
 *  recorded falls back to its issue date. `copy` is the words for this
 *  enrolment (certCopyFor); left out, the course's own. */
export function enrolmentCertificateSheet(args: {
  course: CertifiedCourseSlug;
  holder: string;
  firm: string | null;
  track: string | null;
  completedAt: Date | null;
  issuedAt: Date;
  expiresAt: Date;
  serial: string;
  /* The holder's edition and module rows: AI Cleared's five or seven
   * (clearedEdition), AI Fluent's edition 2 list (fluentLibraryCertCopy). */
  edition?: number | null;
  modules?: readonly { module: number; completedAt: Date | null }[];
  /* Only for tests and previews: words already worked out by certCopyFor. */
  copy?: CertCopy;
}): CertificateSheet {
  const c = COURSES[args.course];
  const copy = args.copy ?? certCopyFor(args.course, { ...args, modules: args.modules ?? [] });
  const facts = [
    ...(args.track ? [{ label: "Track", value: args.track }] : []),
    { label: "Completed", value: fmtDate(args.completedAt ?? args.issuedAt) },
    { label: "Course length", value: copy.length },
    { label: "Modules", value: modulesFact(copy) },
    { label: "Valid until", value: fmtDate(args.expiresAt) },
    { label: "Serial", value: args.serial },
  ];
  return {
    course: args.course,
    holder: args.holder,
    of: args.firm,
    courseName: c.name,
    summary: copy.summary,
    ...(copy.listed ? { listed: { heading: `Every module passed (${copy.listed.length})`, items: copy.listed } } : {}),
    chips: copy.chips,
    facts,
  };
}

export type IssueResult =
  | { ok: true; serial: string; issuedAt: Date; expiresAt: Date; score: number; alreadyIssued: boolean }
  | { ok: false; reason: "not-complete" | "not-found" | "not-issued" };

/* Idempotent: a certificate already issued is always returned, so its
 * holder keeps the page and the PDF. A new one is made only on a course
 * whose `certificate` flag is on (every course, owner 2026-12-08), and only
 * once the server has recorded the enrolment complete (completedAt, set by
 * completeIfFinished from the saved module rows), never on the browser's
 * word. "not-issued" means a course with the flag off.
 * The serial prefix follows the enrolment's course. */
export async function issueCertificate(enrolmentId: string): Promise<IssueResult> {
  const enrolment = await prisma.enrolment.findUnique({ where: { id: enrolmentId }, include: { certificate: true, product: { select: { slug: true } } } });
  if (!enrolment) return { ok: false, reason: "not-found" };
  if (enrolment.certificate) {
    const c = enrolment.certificate;
    return { ok: true, serial: c.serial, issuedAt: c.issuedAt, expiresAt: c.expiresAt, score: c.score, alreadyIssued: true };
  }
  const course = isCourseSlug(enrolment.product.slug) ? COURSES[enrolment.product.slug] : null;
  if (!course?.certificate || !course.serialPrefix) return { ok: false, reason: "not-issued" };
  if (!enrolment.completedAt) return { ok: false, reason: "not-complete" };
  /* The first issue is for someone who holds the course; one already issued
     was handed back above and always opens. */
  if (!(await holdsCourse(enrolment.userId, enrolment.product.slug))) return { ok: false, reason: "not-found" };
  const prefix = course.serialPrefix;
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt);
  expiresAt.setMonth(expiresAt.getMonth() + CERTIFICATE_MONTHS);
  const score = enrolment.finalScore ?? 0;
  for (let attempt = 0; attempt < 5; attempt++) {
    const serial = makeSerial(prefix);
    try {
      const c = await prisma.certificate.create({ data: { enrolmentId, orgId: enrolment.orgId, serial, score, issuedAt, expiresAt } });
      return { ok: true, serial: c.serial, issuedAt: c.issuedAt, expiresAt: c.expiresAt, score: c.score, alreadyIssued: false };
    } catch (err) {
      /* a serial collision is astronomically unlikely; try once more */
      if (attempt === 4) throw err;
    }
  }
  throw new Error("issueCertificate: could not allocate a serial");
}

export function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

/* The learner's copy by email: a link to the certificate page and the
 * serial. The PDF itself stays behind sign-in. AI Fluent edition 2 is not
 * every module of the library: it says what was completed (the core, the
 * modules they chose, the final assessment). Every other course and
 * edition says what it always has. */
export async function emailCertificate(args: { to: string; holder: string; firm: string; serial: string; expiresAt: Date; origin: string; course?: CertifiedCourseSlug; edition?: number | null }) {
  const slug = args.course ?? "ai-cleared";
  const course = COURSES[slug];
  const where = args.firm ? ` at ${args.firm}` : "";
  return sendCertificateEmail({
    to: args.to,
    brand: course.brand,
    courseName: course.name,
    doneName: course.doneName,
    holder: args.holder,
    where,
    completed: slug === "ai-fluent" && certificateEditionOf(args.edition) === 2 ? `You completed ${course.name}${where}: the core modules, the modules you chose, and the final assessment` : undefined,
    serial: args.serial,
    validUntil: args.expiresAt,
    page: `${args.origin}${course.base}/certificate`,
  });
}

/* The same email for any course's certificate. `completed` replaces the
 * "You completed every module of ..." sentence (no full stop). */
export async function sendCertificateEmail(args: { to: string; brand: string; courseName: string; doneName: string; holder: string; heading?: string; where?: string; completed?: string; serial: string; validUntil?: Date | null; page: string }) {
  const course = { brand: args.brand, name: args.courseName, doneName: args.doneName };
  const page = args.page;
  const where = args.where ?? "";
  const heading = args.heading ?? `You are ${course.doneName}, ${args.holder}`;
  const completed = args.completed ?? `You completed every module of ${course.name}${where}`;
  const html = `
    <div style="font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif;color:#14161d;max-width:560px;margin:0 auto;padding:24px">
      <p style="font-family:ui-monospace,Consolas,monospace;font-size:11px;letter-spacing:.2em;color:#0a7085;margin:0 0 16px">${course.brand}</p>
      <h1 style="font-size:22px;margin:0 0 12px">${escapeHtml(heading)}</h1>
      <p style="font-size:15px;line-height:1.55;margin:0 0 12px">${escapeHtml(completed)}. Your certificate is ready to download; its serial is below.</p>
      <p style="font-size:15px;line-height:1.55;margin:0 0 4px"><b>Serial:</b> ${escapeHtml(args.serial)}</p>
      ${args.validUntil ? `<p style="font-size:15px;line-height:1.55;margin:0 0 20px"><b>Valid until:</b> ${fmtDate(args.validUntil)}</p>` : '<p style="margin:0 0 16px"></p>'}
      <p style="margin:0 0 10px"><a href="${page}" style="display:inline-block;background:#0a7085;color:#fff;text-decoration:none;padding:11px 18px;border-radius:8px;font-weight:600">Download your certificate</a></p>
    </div>`;
  const text = `${heading}\n\n${completed}.\nSerial: ${args.serial}\n${args.validUntil ? `Valid until: ${fmtDate(args.validUntil)}\n` : ""}\nDownload: ${page}\n`;
  return sendEmail({ to: args.to, subject: `Your ${course.name} certificate`, html, text });
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}
