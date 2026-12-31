import { prisma } from "@/app/lib/prisma";

/* The AlgorithmX side of individuals: everyone who has signed up for a
 * course directly (not via a school or firm). Read-only for now - no
 * create action, since individuals sign themselves up; staff just need
 * to see who's there. Never import from a client component. */

const SMOKE_DOMAIN = "@algorithmx-ci.invalid";

export interface IndividualProduct {
  slug: string;
  name: string;
  source: string;
  grantedAt: string;
}

export interface IndividualChild {
  id: string;
  name: string;
}

/** One card payment for one course. */
export interface IndividualPayment {
  id: string;
  slug: string;
  amountPence: number;
  purchasedAt: string;
  refundedAt: string | null;
}

export interface IndividualRow {
  id: string;
  name: string | null;
  email: string;
  createdAt: string;
  products: IndividualProduct[];
  children: IndividualChild[];
  lastActive: string | null;
}

/* Everything that shows a person was here: their last sign-in, plus the
 * newest save from every course. Only the latest row of each is read.
 * Before this, "Last active" looked at Cyber Heroes (family children)
 * and Cyber Pro only, so an Ops, Explorers, Desk Ready or workplace
 * learner always showed "never". */
const latest = { take: 1 } as const;
const ACTIVITY = {
  lastSignInAt: true,
  children: { where: { classId: null }, select: { id: true, name: true, progress: { select: { updatedAt: true }, orderBy: { updatedAt: "desc" }, ...latest } } },
  proProgress: { select: { completedAt: true }, orderBy: { completedAt: "desc" }, ...latest },
  deskProgress: { select: { completedAt: true }, orderBy: { completedAt: "desc" }, ...latest },
  courseUnitCompletions: { select: { completedAt: true }, orderBy: { completedAt: "desc" }, ...latest },
  resumePoints: { select: { updatedAt: true }, orderBy: { updatedAt: "desc" }, ...latest },
  learningDays: { select: { day: true }, orderBy: { day: "desc" }, ...latest },
  enrolments: { select: { modules: { select: { updatedAt: true }, orderBy: { updatedAt: "desc" }, ...latest } } },
} as const;

type Stamp = { updatedAt?: Date; completedAt?: Date; day?: Date };

export function lastActiveOf(u: {
  lastSignInAt: Date | null;
  children: { progress: Stamp[] }[];
  proProgress: Stamp[];
  deskProgress: Stamp[];
  courseUnitCompletions: Stamp[];
  resumePoints: Stamp[];
  learningDays: Stamp[];
  enrolments: { modules: Stamp[] }[];
}): Date | null {
  const rows: Stamp[] = [
    ...u.children.flatMap((c) => c.progress),
    ...u.proProgress,
    ...u.deskProgress,
    ...u.courseUnitCompletions,
    ...u.resumePoints,
    ...u.learningDays,
    ...u.enrolments.flatMap((e) => e.modules),
  ];
  const times = rows.map((r) => (r.updatedAt ?? r.completedAt ?? r.day)?.getTime() ?? 0);
  if (u.lastSignInAt) times.push(u.lastSignInAt.getTime());
  const max = Math.max(0, ...times);
  return max > 0 ? new Date(max) : null;
}

type ActivityFields = Omit<Parameters<typeof lastActiveOf>[0], "children"> & { children: { id: string; name: string; progress: Stamp[] }[] };

function toRow(u: ActivityFields & {
  id: string;
  name: string | null;
  email: string;
  createdAt: Date;
  entitlements: { source: string; grantedAt: Date; product: { slug: string; name: string } }[];
}): IndividualRow {
  const last = lastActiveOf(u);
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    createdAt: u.createdAt.toISOString(),
    products: u.entitlements.map((e) => ({ slug: e.product.slug, name: e.product.name, source: e.source, grantedAt: e.grantedAt.toISOString() })),
    children: u.children.map((c) => ({ id: c.id, name: c.name })),
    lastActive: last ? last.toISOString() : null,
  };
}

/* "Signed up for a course directly": real people (not staff, not a
 * school pupil, not a smoke-test account) who hold at least one
 * Entitlement. Excludes teachers/firm-admins whose only access is via
 * their school/firm, since that's covered on the other two tabs. */
export async function listIndividuals(): Promise<IndividualRow[]> {
  const users = await prisma.user.findMany({
    where: {
      role: { notIn: ["staff", "pupil"] },
      email: { not: { endsWith: SMOKE_DOMAIN } },
      /* or once paid for one: a refund closes the course, and the person
         and their payment must stay findable */
      OR: [{ entitlements: { some: {} } }, { consumerPurchases: { some: {} } }],
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      entitlements: { select: { source: true, grantedAt: true, product: { select: { slug: true, name: true } } } },
      // Family children only (inside ACTIVITY) - a school pupil (classId
      // set) is covered on the Schools tab, not here.
      ...ACTIVITY,
    },
  });
  return users.map(toRow);
}

/** Their card payments, newest first. */
export async function listPayments(userId: string): Promise<IndividualPayment[]> {
  const rows = await prisma.consumerPurchase.findMany({
    where: { userId },
    orderBy: { purchasedAt: "desc" },
    select: { id: true, slug: true, amountPence: true, purchasedAt: true, refundedAt: true },
  });
  return rows.map((r) => ({ ...r, purchasedAt: r.purchasedAt.toISOString(), refundedAt: r.refundedAt?.toISOString() ?? null }));
}

export async function getIndividual(id: string): Promise<IndividualRow | null> {
  const u = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      createdAt: true,
      entitlements: { select: { source: true, grantedAt: true, product: { select: { slug: true, name: true } } } },
      ...ACTIVITY,
    },
  });
  return u ? toRow(u) : null;
}

export function platformIndividualTotals(rows: IndividualRow[]) {
  return {
    individuals: rows.length,
    withChildren: rows.filter((r) => r.children.length > 0).length,
    entitlements: rows.reduce((a, r) => a + r.products.length, 0),
  };
}
