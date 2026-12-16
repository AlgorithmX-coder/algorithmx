/* The accreditation line on every certificate, in one place.
 *
 * Owner, 2026-12-08: the certificates are going for accreditation. Until it
 * is granted nothing about it may show, so everything here sits behind ONE
 * switch, ACCREDITATION_LIVE, which is off. With it off every certificate
 * prints exactly as it does without this file: no line, no logo and no gap
 * where they would go.
 *
 * Owner, 2026-12-16: switched on. CPD International Group sent the official
 * seals: every CPD course prints CPD26-803, every YLEA course CPD26-126,
 * with the seal (accreditationSeals.ts).
 *
 * Turning it on prints, near the serial, one calm line per scheme the
 * course is in, "<scheme> · <reference>", and, for a scheme given a logo,
 * the logo with its reference under it (at most two). The references are
 * the course numbers on the official seals; one per scheme.
 *
 * Pure data and pure functions: no Prisma, no jsPDF, no React, so the PDF
 * template (certificateSheet.ts) and the on-screen certificate
 * (LightTable.tsx) read the same answer. */

import { CPD_SEAL_PNG, SEAL_PX, YLEA_SEAL_PNG } from "./accreditationSeals";

/** The launch switch. On since the accreditation was granted (2026-12-16). */
export const ACCREDITATION_LIVE = true;

/** Every course that has, or will have, a certificate. */
export type CertificateCourse =
  | "cyber-heroes"
  | "cyber-explorers"
  | "cyber-ops"
  | "cyber-pro"
  | "desk-ready"
  | "ai-cleared"
  | "ai-fluent"
  | "cyber-awareness";

export interface AccreditationLogo {
  /** A PNG data URL (jsPDF and <img> both take it), and its size in pixels. */
  png: string;
  w: number;
  h: number;
}

export interface AccreditationScheme {
  /** The scheme as printed: "CPD accredited". */
  scheme: string;
  /** Its reference for this course: "CPD 26-000". */
  reference: string;
  /** Who awards it, for the record; not printed. */
  awardedBy: string;
  /** The scheme's logo, once there is one to use. */
  logo: AccreditationLogo | null;
}

/* The two schemes (owner, 2026-12-08: "both by CPD"). */
const YOUTH = (reference: string): AccreditationScheme => ({
  scheme: "Youth Learning Excellence Accreditation",
  reference,
  awardedBy: "CPD",
  logo: { png: YLEA_SEAL_PNG, w: SEAL_PX, h: SEAL_PX },
});
const CPD = (reference: string): AccreditationScheme => ({
  scheme: "CPD accredited",
  reference,
  awardedBy: "CPD",
  logo: { png: CPD_SEAL_PNG, w: SEAL_PX, h: SEAL_PX },
});

/** Which schemes each course is in. At most two are ever printed. */
export const ACCREDITATION: Record<CertificateCourse, readonly AccreditationScheme[]> = {
  "cyber-heroes": [YOUTH("CPD26-126")],
  "cyber-explorers": [YOUTH("CPD26-126")],
  "cyber-ops": [YOUTH("CPD26-126")],
  "cyber-pro": [CPD("CPD26-803")],
  "desk-ready": [CPD("CPD26-803")],
  "ai-cleared": [CPD("CPD26-803")],
  "ai-fluent": [CPD("CPD26-803")],
  "cyber-awareness": [CPD("CPD26-803")],
};

/** The most a certificate has room for. */
export const MAX_ACCREDITATIONS = 2;

/** What a course's certificate shows: nothing while the switch is off.
 *  `live` and `table` are for tests and previews; leave them out. */
export function accreditationsFor(
  course: CertificateCourse,
  live: boolean = ACCREDITATION_LIVE,
  table: Partial<Record<CertificateCourse, readonly AccreditationScheme[]>> = ACCREDITATION,
): AccreditationScheme[] {
  if (!live) return [];
  return [...(table[course] ?? [])].slice(0, MAX_ACCREDITATIONS);
}

/** What the on-screen certificate shows for one scheme: the line and its seal. */
export interface AccreditationShown {
  line: string;
  /** The seal as a PNG data URL, or null for a scheme without one. */
  seal: string | null;
  alt: string;
}

export function accreditationShown(a: AccreditationScheme): AccreditationShown {
  return { line: accreditationLine(a), seal: a.logo?.png ?? null, alt: `${a.scheme} seal, ${a.reference}` };
}

/** The printed line for one scheme. */
export function accreditationLine(a: AccreditationScheme): string {
  return `${a.scheme} · ${a.reference}`;
}
