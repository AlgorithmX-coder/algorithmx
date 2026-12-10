/**
 * Finished units kept on the ACCOUNT (the CourseUnitCompletion table, which
 * the certificates also read): a Cyber Explorers case or a Cyber Ops module
 * the signed-in account's learner has finished, with its XP / reputation and,
 * for Ops, the finding it filed.
 *
 * Why this exists: the older Progress / OpsFinding rows hang off a
 * ChildProfile, and only Cyber Heroes onboarding and school rosters ever make
 * one. A family, individual or tester account on Explorers or Ops has none,
 * so the Explorers map and the Ops portfolio showed nothing it finished on
 * another device. Every finish is written here for every learner; a learner
 * with a ChildProfile (a school pupil) also keeps getting the Progress /
 * OpsFinding rows as before. Reads take both and merge them, so nothing
 * finished before this existed is lost.
 *
 * Server only (it talks to the database). The merge helpers at the bottom are
 * pure so they can be tested without one.
 */

import type { OpsSeverity, Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";

export const FINISH_COURSES = ["explorers", "ops"] as const;
export type FinishCourse = (typeof FINISH_COURSES)[number];

export const isFinishUnit = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 20;

const cleanXp = (xp: unknown): number => (typeof xp === "number" && Number.isFinite(xp) && xp > 0 ? Math.min(Math.trunc(xp), 100_000) : 0);

/** The finding an Ops module files, as kept in CourseUnitCompletion.detail. */
export type OpsFindingDetail = {
  callsign: string;
  title: string;
  severity: OpsSeverity;
  cvss: string;
  location: string;
  impact: string;
  fix: string;
  flag: string;
};

const SEVERITIES: readonly OpsSeverity[] = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

/** A stored detail checked back into shape, or null if it is not one. */
export function readOpsDetail(raw: unknown): OpsFindingDetail | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const str = (k: string) => (typeof o[k] === "string" ? (o[k] as string) : null);
  const title = str("title");
  const severity = str("severity") as OpsSeverity | null;
  if (!title || !severity || !SEVERITIES.includes(severity)) return null;
  return {
    callsign: str("callsign") ?? "OPERATOR",
    title,
    severity,
    cvss: str("cvss") ?? "",
    location: str("location") ?? "",
    impact: str("impact") ?? "",
    fix: str("fix") ?? "",
    flag: str("flag") ?? "",
  };
}

/**
 * Record that this account's learner finished one unit (the same row the
 * certificate counts, courseCompletion.ts). Re-finishing keeps the first
 * finish date and the best XP, and replaces the Ops finding with the newest.
 * `learner` is the account's active child profile id, or "" for the account
 * holder (courseCompletion.learnerOn). Throws on a database failure, so the
 * caller can report "not saved" and the client can try again.
 */
export async function recordFinish(
  userId: string,
  course: FinishCourse,
  unit: number,
  learner: string,
  opts: { xp?: number; detail?: OpsFindingDetail } = {},
): Promise<{ xp: number }> {
  if (!isFinishUnit(unit)) throw new Error("bad unit");
  const xp = cleanXp(opts.xp);
  const detail = opts.detail ? (opts.detail as unknown as Prisma.InputJsonValue) : undefined;
  const key = { userId_course_learner_unit: { userId, course, learner, unit } };
  const existing = await prisma.courseUnitCompletion.findUnique({ where: key, select: { xp: true } });
  const best = Math.max(existing?.xp ?? 0, xp);
  await prisma.courseUnitCompletion.upsert({
    where: key,
    create: { userId, course, learner, unit, xp: best, ...(detail ? { detail } : {}) },
    update: { xp: best, ...(detail ? { detail } : {}) },
  });
  return { xp: best };
}

export type FinishRow = { unit: number; xp: number; detail: unknown; finishedAt: Date };

/** Every unit this account's learner has finished in one course. */
export async function listFinishes(userId: string, course: FinishCourse, learner: string): Promise<FinishRow[]> {
  const rows = await prisma.courseUnitCompletion.findMany({
    where: { userId, course, learner },
    select: { unit: true, xp: true, detail: true, completedAt: true },
    orderBy: { unit: "asc" },
  });
  return rows.map((r) => ({ unit: r.unit, xp: r.xp, detail: r.detail, finishedAt: r.completedAt }));
}

/* ------------------------------------------------------------ pure merges */

export type CaseProgress = { completed: boolean; screen: number; xp: number };

/**
 * Explorers: the ChildProfile's Progress rows (school pupils, and anyone who
 * saved before the account copy) merged with the account's finished cases. A case
 * is finished if either says so; XP per case is the better of the two.
 */
export function mergeExplorers(
  childRows: { week: number; screen: number; xp: number; completedAt: Date | null }[],
  finishes: { unit: number; xp: number }[],
): { byCase: Record<number, CaseProgress>; totalXp: number } {
  const byCase: Record<number, CaseProgress> = {};
  for (const r of childRows) {
    byCase[r.week] = { completed: r.completedAt != null, screen: r.screen, xp: r.xp };
  }
  for (const f of finishes) {
    const prev = byCase[f.unit];
    byCase[f.unit] = { completed: true, screen: Math.max(prev?.screen ?? 0, 99), xp: Math.max(prev?.xp ?? 0, f.xp) };
  }
  const totalXp = Object.values(byCase).reduce((s, c) => s + c.xp, 0);
  return { byCase, totalXp };
}

export type PortfolioFinding = OpsFindingDetail & { module: number; filedAt: Date };

/**
 * Ops: the ChildProfile's findings + Progress (school pupils, and anything
 * filed before the account copy) merged with the account's finished modules.
 * One finding per module (the ChildProfile's copy wins when both exist: it is
 * the same finding); reputation per module is the better of the two.
 */
export function mergeOps(
  child: {
    findings: (OpsFindingDetail & { week: number; createdAt: Date })[];
    progress: { week: number; xp: number; completed: boolean }[];
  },
  finishes: FinishRow[],
): { findings: PortfolioFinding[]; totalRep: number; completedModules: number; callsign: string | null } {
  const byModule = new Map<number, PortfolioFinding>();
  for (const f of child.findings) {
    const { week, createdAt, ...rest } = f;
    byModule.set(week, { ...rest, module: week, filedAt: createdAt });
  }
  for (const f of finishes) {
    if (byModule.has(f.unit)) continue;
    const d = readOpsDetail(f.detail);
    if (d) byModule.set(f.unit, { ...d, module: f.unit, filedAt: f.finishedAt });
  }
  const repBy = new Map<number, number>();
  const done = new Set<number>();
  for (const p of child.progress) {
    repBy.set(p.week, Math.max(repBy.get(p.week) ?? 0, p.xp));
    if (p.completed) done.add(p.week);
  }
  for (const f of finishes) {
    repBy.set(f.unit, Math.max(repBy.get(f.unit) ?? 0, f.xp));
    done.add(f.unit);
  }
  const findings = [...byModule.values()].sort((a, b) => a.module - b.module);
  // The callsign on the highest module filed, as the old single-table read gave.
  const newest = findings[findings.length - 1];
  return {
    findings,
    totalRep: [...repBy.values()].reduce((s, x) => s + x, 0),
    completedModules: done.size,
    callsign: newest?.callsign ?? null,
  };
}
