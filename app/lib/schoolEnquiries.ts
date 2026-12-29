import { prisma } from "@/app/lib/prisma";

/**
 * Enquiries: the leads from the /schools form and, since 2026-12-28, the
 * /corporate form. Every customer who is not an individual starts here
 * (owner): enquiry, conversation, invoice, paid, onboard. Clubs and other
 * learning groups come in through the schools form and are treated as
 * schools. The file keeps its old name so its many importers do not move.
 *
 * The labels live here rather than in the route because two screens read
 * them now. The form stores the raw key it was given; the email and the
 * staff console both turn that key into words, and they have to agree, or
 * a staff member reads "slt" while the email they were sent said "Deputy
 * head". One map, two readers.
 */
export const ROLE_LABELS: Record<string, string> = {
  head: "Headteacher or principal",
  slt: "Deputy head or SLT",
  computing: "Computing or online-safety lead",
  teacher: "Class teacher",
  it: "IT or network manager",
  /* Added 2026-12-04 for the youth clubs, home-ed groups and online
     schools the same package is sold to. Older rows never carry it. */
  leader: "Group leader, tutor or organiser",
  other: "Other",
};

export const PHASE_LABELS: Record<string, string> = {
  primary: "Primary",
  secondary: "Secondary",
  both: "Primary and secondary",
};

export const SIZE_LABELS: Record<string, string> = {
  u100: "Under 100 pupils",
  "100-300": "100 to 300 pupils",
  "300-600": "300 to 600 pupils",
  "600+": "600+ pupils",
};

/* The /corporate form's own choices. Moved here from its route so the
   email and the console read one map, the same as the schools labels. */
export const COMPANY_ROLE_LABELS: Record<string, string> = {
  hr: "HR, people or L&D",
  it: "IT or information security",
  dpo: "DPO, risk or compliance",
  partner: "Partner, director or owner",
  ops: "Operations or office management",
  other: "Other",
};

export const COMPANY_SIZE_LABELS: Record<string, string> = {
  u10: "Under 10 staff",
  "10-49": "10 to 49 staff",
  "50-249": "50 to 249 staff",
  "250-999": "250 to 999 staff",
  "1000+": "1,000+ staff",
};

export type EnquiryKind = "school" | "company";
export const ENQUIRY_KINDS: readonly EnquiryKind[] = ["school", "company"];

/** Anything that is not a company is a school, which is what every row
    written before the column existed is. */
export function enquiryKind(raw: string | null | undefined): EnquiryKind {
  return raw === "company" ? "company" : "school";
}

export function roleLabel(key: string | null | undefined, kind: EnquiryKind = "school"): string {
  const map = kind === "company" ? COMPANY_ROLE_LABELS : ROLE_LABELS;
  return (key && map[key]) || "Not given";
}
export function phaseLabel(key: string | null | undefined): string {
  return (key && PHASE_LABELS[key]) || "Not given";
}
export function sizeLabel(key: string | null | undefined, kind: EnquiryKind = "school"): string {
  const map = kind === "company" ? COMPANY_SIZE_LABELS : SIZE_LABELS;
  return (key && map[key]) || "Not given";
}

export interface EnquiryRow {
  id: string;
  kind: EnquiryKind;
  name: string;
  email: string;
  /** Empty when they left it blank. */
  phone: string;
  /** The organisation's name: the school, the group or the company. */
  school: string;
  role: string;
  /** Schools only. Empty for a company. */
  phase: string;
  size: string;
  message: string;
  /** False means the lead is here but nobody was emailed about it. */
  emailed: boolean;
  /** "new" until staff reply from /admin, then "talking". */
  stage: string;
  handledAt: Date | null;
  createdAt: Date;
}

/**
 * The enquiries, newest first, schools and companies together unless
 * `kind` narrows it.
 *
 * `handled: false` is the working list, which is what the console shows by
 * default: a list of people waiting for an answer, not an archive.
 */
export async function listEnquiries(args?: {
  handled?: boolean;
  kind?: EnquiryKind;
  take?: number;
}): Promise<EnquiryRow[]> {
  const handled = args?.handled === undefined ? {} : args.handled ? { handledAt: { not: null } } : { handledAt: null };
  const rows = await prisma.schoolEnquiry.findMany({
    where: { ...handled, ...(args?.kind ? { kind: args.kind } : {}) },
    orderBy: { createdAt: "desc" },
    take: args?.take ?? 50,
  });
  return rows.map((r) => {
    const kind = enquiryKind(r.kind);
    return {
      id: r.id,
      kind,
      name: r.name,
      email: r.email,
      phone: r.phone ?? "",
      school: r.school,
      role: roleLabel(r.role, kind),
      phase: kind === "company" ? "" : phaseLabel(r.phase),
      size: sizeLabel(r.size, kind),
      message: r.message ?? "",
      emailed: r.emailed,
      stage: r.stage,
      handledAt: r.handledAt,
      createdAt: r.createdAt,
    };
  });
}

/** How many are waiting, for the heading and the red number on the tab. */
export async function countUnhandledEnquiries(kind?: EnquiryKind): Promise<number> {
  return prisma.schoolEnquiry.count({ where: { handledAt: null, ...(kind ? { kind } : {}) } });
}

/**
 * Mark one dealt with, or put it back.
 *
 * Nothing is deleted: a lead that was answered and came to nothing is still
 * the evidence that the school was spoken to, and a staff member who ticks
 * the wrong row has to be able to untick it.
 */
export async function setEnquiryHandled(args: {
  id: string;
  handled: boolean;
  staffUserId: string;
}): Promise<boolean> {
  const done = await prisma.schoolEnquiry.updateMany({
    where: { id: args.id },
    data: args.handled
      ? { handledAt: new Date(), handledBy: args.staffUserId }
      : { handledAt: null, handledBy: null },
  });
  return done.count === 1;
}
