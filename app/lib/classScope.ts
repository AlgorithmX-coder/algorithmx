/**
 * Which classes somebody may open.
 *
 * Owner, 2026-11-29: a teacher opens their own classes, and whoever holds the
 * licence opens every class in the school. Until then every teacher could
 * open all of them, names and all, although the invite email has always said
 * "your own classes".
 *
 * A scope goes INTO the query as a filter, never after it, so a class that is
 * not theirs is simply not found. No Prisma import, so it is tested alone.
 */
export interface ClassScope {
  orgId: string;
  /** Set for a teacher: only the classes they own. Absent for a head. */
  teacherId?: string;
}

export function scopeFor(m: { orgId: string; role: string; userId: string }): ClassScope {
  return m.role === "ADMIN" ? { orgId: m.orgId } : { orgId: m.orgId, teacherId: m.userId };
}

/** The same thing as a Class filter. */
export function classWhere(scope: ClassScope): { orgId: string; teacherId?: string } {
  return scope.teacherId ? { orgId: scope.orgId, teacherId: scope.teacherId } : { orgId: scope.orgId };
}
