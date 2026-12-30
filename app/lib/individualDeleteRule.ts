/* Who staff may delete from an individual's admin page, and the refusal in
 * words for everyone else. Pure, so every rule is pinned by a test; the
 * facts are gathered and the rows deleted in individualDelete.ts.
 *
 * Owner, 2026-12-27: the site opens with free sign-up still on, and anyone
 * who signs up who should not have is removed by hand. Revoking a course
 * does not stick while free access is on (requireCourse grants it again),
 * so the only real removal is the account itself. Someone a school or a
 * firm put on the platform is that organisation's to remove.
 *
 * Owner, 2026-12-30: a paying customer can be deleted from the button too,
 * once staff confirm they mean to (deletePaidNotice). The payment record is
 * kept, no longer tied to an account. */

export interface DeleteFacts {
  /** The staff member is looking at their own account. */
  isSelf: boolean;
  /** Role "staff", or the address is in PLATFORM_STAFF_EMAILS. */
  isStaff: boolean;
  role: string;
  /** Schools of the child profiles that sit in a class (a school pupil). */
  pupilAt: string[];
  /** Schools whose classes this person teaches. */
  teachesAt: string[];
  /** Teacher invites this account has claimed. */
  teacherInvites: number;
  /** Organisation memberships, school or firm. */
  memberships: { orgName: string; school: boolean }[];
  /** Firms whose seats this account has claimed. */
  seatsAt: string[];
  /** Enrolments under a real firm (not the house record individuals share). */
  firmEnrolmentsAt: string[];
  /** The source of every entitlement: PURCHASE, MANUAL or BUNDLE. */
  sources: string[];
  /** Card payments for a course, refunded or not. */
  purchases: { refunded: boolean }[];
}

const first = (names: string[]) => names.find(Boolean) ?? null;

export function deleteRefusal(f: DeleteFacts): string | null {
  if (f.isSelf) return "You cannot delete your own account.";
  if (f.isStaff) return "This is a staff account. Staff accounts cannot be deleted from here.";

  const school = first([...f.pupilAt, ...f.teachesAt, ...f.memberships.filter((m) => m.school).map((m) => m.orgName)]);
  if (f.role === "pupil" || f.pupilAt.length > 0) {
    return `This person is a pupil${school ? ` at ${school}` : ""}. Remove them from that school's page in Schools.`;
  }
  if (f.teachesAt.length > 0 || f.teacherInvites > 0 || f.memberships.some((m) => m.school)) {
    return `This person is a teacher at ${school ?? "a school"}. Remove them from that school's page in Schools.`;
  }

  const firm = first([...f.memberships.filter((m) => !m.school).map((m) => m.orgName), ...f.seatsAt, ...f.firmEnrolmentsAt]);
  if (firm) return `This person belongs to ${firm}. Remove them from that firm's page in Firms.`;

  /* BUNDLE access comes with a school place or a firm seat, caught above.
     Anything else that was neither given free nor bought by this person is
     not ours to remove here. */
  if (f.sources.some((s) => s !== "MANUAL" && s !== "PURCHASE")) return "This person has course access that was not given free. Only free accounts can be deleted here.";
  return null;
}

export interface PaidNotice {
  /** They have bought a course, refunded or not. */
  paid: boolean;
  /** Some of what they paid has not been refunded, as far as we know. */
  unrefunded: boolean;
}

/** Whether this is a paying customer. The page shows the warning and the
 *  tick box from it, and the server asks for the confirmation from it. */
export function deletePaidNotice(f: Pick<DeleteFacts, "sources" | "purchases">): PaidNotice {
  const bought = f.sources.includes("PURCHASE");
  return {
    paid: bought || f.purchases.length > 0,
    unrefunded: bought || f.purchases.some((p) => !p.refunded),
  };
}
