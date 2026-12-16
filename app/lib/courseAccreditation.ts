/* Which accreditation each course holds, for the public pages.
 *
 * Owner, 2026-12-08: approved by CPD International Group. The youth
 * cybersecurity courses hold the Youth Learning Excellence Accreditation
 * (YLEA); Cyber Pro and the workplace courses are CPD accredited.
 *
 * The seals are the body's own artwork: never recolour or redraw them.
 * 2026-12-16: the official files CPD International Group sent, with the
 * course numbers CPD26-803 (CPD) and CPD26-126 (YLEA). New file names so
 * no cached copy of the old seals is ever served. */

export type AccreditedCourse =
  | "cyber-heroes"
  | "cyber-explorers"
  | "cyber-ops"
  | "cyber-pro"
  | "desk-ready"
  | "ai-cleared"
  | "ai-fluent"
  | "cyber-awareness";

export interface CourseAccreditation {
  scheme: "cpd" | "ylea";
  /** Short label beside the seal. */
  label: string;
  /** One plain sentence, for a card or a caption. */
  line: string;
  /** The seal, a square image on a white ground. */
  seal: string;
  alt: string;
}

const CPD: CourseAccreditation = {
  scheme: "cpd",
  label: "CPD accredited course",
  line: "Accredited for continuing professional development by CPD International Group.",
  seal: "/logos/cpd-accredited-course-cpd26-803.webp",
  alt: "CPD Accredited Course, CPD26-803, CPD International Group",
};

const YLEA: CourseAccreditation = {
  scheme: "ylea",
  label: "YLEA accredited course",
  line: "Holds the Youth Learning Excellence Accreditation from CPD International Group.",
  seal: "/logos/ylea-accredited-course-cpd26-126.webp",
  alt: "YLEA Accredited Course, Youth Learning Excellence Accreditation, CPD26-126, CPD International Group",
};

export const COURSE_ACCREDITATION: Record<AccreditedCourse, CourseAccreditation> = {
  "cyber-heroes": YLEA,
  "cyber-explorers": YLEA,
  "cyber-ops": YLEA,
  "cyber-pro": CPD,
  "desk-ready": CPD,
  "ai-cleared": CPD,
  "ai-fluent": CPD,
  "cyber-awareness": CPD,
};

/** Each course's public landing page. */
const BY_HREF: Record<string, AccreditedCourse> = {
  "/cyberheroes": "cyber-heroes",
  "/cyberexplorers": "cyber-explorers",
  "/ops": "cyber-ops",
  "/pro": "cyber-pro",
  "/desk-ready": "desk-ready",
  "/ai-cleared": "ai-cleared",
  "/ai-fluent": "ai-fluent",
  "/cyber-awareness": "cyber-awareness",
};

/** The accreditation of the course a landing link points at, if any. */
export function accreditationForHref(href: string | undefined): CourseAccreditation | null {
  const course = href ? BY_HREF[href] : undefined;
  return course ? COURSE_ACCREDITATION[course] : null;
}

/** The short chip wording for a card. */
export const chipLabel = (a: CourseAccreditation): string => (a.scheme === "cpd" ? "CPD ACCREDITED" : "YLEA ACCREDITED");

/** Which accreditation a page's proof band shows. */
export type BandAccreditation = "cpd" | "ylea" | "both";

export interface BandAccreditationMark {
  name: string;
  copy: string;
  seals: { src: string; alt: string }[];
}

/** The first column of the proof band: the seal, or both seals, with a
 *  name and a line. "both" is for pages that sell youth and adult courses
 *  together (/schools). */
export function bandAccreditation(kind: BandAccreditation): BandAccreditationMark {
  if (kind === "both") {
    return {
      name: "Accredited courses",
      copy: "Every course holds a CPD International Group accreditation: YLEA for young learners, CPD for adults.",
      seals: [YLEA, CPD].map((a) => ({ src: a.seal, alt: a.alt })),
    };
  }
  const a = kind === "cpd" ? CPD : YLEA;
  return { name: a.label, copy: a.line, seals: [{ src: a.seal, alt: a.alt }] };
}
