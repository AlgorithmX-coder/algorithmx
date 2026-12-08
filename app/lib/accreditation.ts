/* The accreditation line on every certificate, in one place.
 *
 * Owner, 2026-12-08: the certificates are going for accreditation. Until it
 * is granted nothing about it may show, so everything here sits behind ONE
 * switch, ACCREDITATION_LIVE, which is off. With it off every certificate
 * prints exactly as it does without this file: no line, no logo and no gap
 * where they would go.
 *
 * Turning it on prints, near the serial, one calm line per scheme the
 * course is in, "<scheme> · <reference>", and, for a scheme given a logo,
 * the logo with its reference under it (at most two). The reference
 * numbers below are the owner's placeholders: change them here, course by
 * course, once the real ones are issued.
 *
 * Pure data and pure functions: no Prisma, no jsPDF, no React, so the PDF
 * template (certificateSheet.ts) and the on-screen certificate
 * (LightTable.tsx) read the same answer. */

/** The launch switch. Off until the accreditation is granted. */
export const ACCREDITATION_LIVE = false;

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
  /** A PNG, as base64, and its size in pixels (for the aspect ratio). */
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
  logo: null,
});
const CPD = (reference: string): AccreditationScheme => ({
  scheme: "CPD accredited",
  reference,
  awardedBy: "CPD",
  logo: null,
});

/** Which schemes each course is in. At most two are ever printed. */
export const ACCREDITATION: Record<CertificateCourse, readonly AccreditationScheme[]> = {
  "cyber-heroes": [YOUTH("YLEA1")],
  "cyber-explorers": [YOUTH("YLEA1")],
  "cyber-ops": [YOUTH("YLEA1")],
  "cyber-pro": [CPD("CPD 26-000")],
  "desk-ready": [CPD("CPD 26-000")],
  "ai-cleared": [CPD("CPD 26-000")],
  "ai-fluent": [CPD("CPD 26-000")],
  "cyber-awareness": [CPD("CPD 26-000")],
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

/** The printed line for one scheme. */
export function accreditationLine(a: AccreditationScheme): string {
  return `${a.scheme} · ${a.reference}`;
}
