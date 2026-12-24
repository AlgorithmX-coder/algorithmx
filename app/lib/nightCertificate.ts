import type { AccreditationScheme, CertificateCourse } from "@/app/lib/accreditation";

/* The "Night foil" certificate (owner approved, 2026-12-23), as data.
 *
 * Every certificate AlgorithmX gives, on paper and on screen, is this one
 * design: a dark ground tinted with the course's colour, a faint dot
 * lattice, a rainbow foil border, the course's own dark-ground lockup, the
 * holder's name, what they did, the facts with the serial, the
 * accreditation seal on a white disc, and the Programme Director's
 * signature. Cyber Heroes swaps the plain ground for the milestone week's
 * picture and gold medal and names a rank instead of a course.
 *
 * This file is the shape both drawings read: the PDF (certificateSheet.ts,
 * jsPDF) and the screen (app/components/certificate/NightCertificate.tsx).
 * Pure data and types, no jsPDF and no images, so a client component may
 * import it. The pictures live in public/certificates/night and, for the
 * PDF, in the generated certificateNight*.ts files
 * (scripts/build-night-certificates.mjs). */

/** The page the design is drawn on: A4 landscape at 96 dpi. Every size in
 *  the PDF and on screen is in these units. */
export const NIGHT_PAGE = { w: 1123, h: 794 } as const;

export type HeroesWeek = 5 | 10 | 15 | 20;

export interface SheetFact {
  label: string;
  value: string;
}

/** One certificate, as both drawings take it. */
export interface CertificateSheet {
  course: CertificateCourse;
  /** The holder's name, as the database has it. */
  holder: string;
  /** "of <company>", for the company courses; left out for an individual. */
  of?: string | null;
  /** "Cyber Pro" */
  courseName: string;
  /** Cyber Heroes only: the milestone week and the rank it gives. */
  heroes?: { week: HeroesWeek; rank: string };
  /** One to four sentences on what the course covered. */
  summary: string;
  /** The outlined chips under the summary. */
  chips?: string[];
  /** The facts row along the foot. The serial goes last. */
  facts: SheetFact[];
  /** More modules than the paper names: the full set, on a second page. */
  listed?: { heading: string; items: string[] };
}

/** How a course looks: its accent (the ground's tint and the seal's glow),
 *  its lockup's width on the page, and whether the CPD Provider Member
 *  badge goes under the seal (the three company courses only). */
export interface NightLook {
  accent: string;
  lockupW: number;
  providerMember: boolean;
}

/* Kept in step with COURSES in scripts/build-night-certificates.mjs, which
 * bakes the accent into each course's PDF ground. */
export const NIGHT_LOOKS: Record<CertificateCourse, NightLook> = {
  "cyber-heroes": { accent: "#a86200", lockupW: 310, providerMember: false },
  "cyber-explorers": { accent: "#0a6675", lockupW: 330, providerMember: false },
  "cyber-ops": { accent: "#5744c9", lockupW: 250, providerMember: false },
  "cyber-pro": { accent: "#b4470f", lockupW: 250, providerMember: false },
  "desk-ready": { accent: "#3a6ee0", lockupW: 235, providerMember: false },
  "ai-cleared": { accent: "#0a7085", lockupW: 215, providerMember: true },
  "ai-fluent": { accent: "#4b3fc0", lockupW: 215, providerMember: true },
  "cyber-awareness": { accent: "#a5117f", lockupW: 260, providerMember: true },
};

/** The lockups' height over width (the brand pack's dark-ground files). */
export const NIGHT_LOCKUP_RATIO: Record<CertificateCourse, number> = {
  "cyber-heroes": 1024 / 4049,
  "cyber-explorers": 1024 / 7027,
  "cyber-ops": 1024 / 4151,
  "cyber-pro": 1024 / 3847,
  "desk-ready": 1024 / 3072,
  "ai-cleared": 1024 / 2901,
  "ai-fluent": 1024 / 3072,
  "cyber-awareness": 1024 / 3772,
};

/** Who signs every certificate (owner, 2026-12-23). */
export const NIGHT_SIGNATORY = { name: "Asad Jalal", title: "Programme Director, AlgorithmX" } as const;

/** "Certificate of completion"; Cyber Heroes gives "of achievement". */
export function nightEyebrow(sheet: Pick<CertificateSheet, "heroes">): string {
  return sheet.heroes ? "Certificate of achievement" : "Certificate of completion";
}

/** The accreditation as the screen shows it: the line and which seal. */
export interface SheetAccreditation {
  line: string;
  seal: "cpd" | "ylea";
  alt: string;
}

/** The first scheme a course is in (one each today), for the seal slot. */
export function sheetAccreditation(list: readonly AccreditationScheme[]): SheetAccreditation | null {
  const a = list[0];
  if (!a) return null;
  return { line: `${a.scheme} · ${a.reference}`, seal: a.seal, alt: `${a.scheme} seal, ${a.reference}` };
}

/** A sheet as the screen takes it: the PDF works its accreditation out
 *  itself, the browser is handed it. */
export type ScreenSheet = CertificateSheet & { accreditation: SheetAccreditation | null };
