/* Which accreditation each course holds, for the public pages.
 *
 * Owner, 2026-12-08: approved by CPD International Group. The youth
 * cybersecurity courses hold the Youth Learning Excellence Accreditation
 * (YLEA); Cyber Pro and the workplace courses are CPD accredited.
 *
 * The seals are the body's own artwork: never recolour or redraw them. */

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
  seal: "/logos/cpd-accredited-course.webp",
  alt: "CPD Accredited Course",
};

const YLEA: CourseAccreditation = {
  scheme: "ylea",
  label: "YLEA accredited course",
  line: "Holds the Youth Learning Excellence Accreditation from CPD International Group.",
  seal: "/logos/ylea-accredited-course.webp",
  alt: "YLEA Accredited Course, Youth Learning Excellence Accreditation, CPD International Group",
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
