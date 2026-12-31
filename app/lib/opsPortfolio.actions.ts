"use server";

/**
 * Cyber Ops persistence — the server actions behind a real engagement.
 *
 * A finished module is kept on the signed-in ACCOUNT for every learner
 * (CourseUnitCompletion via courseFinish.ts, the same row the certificate
 * counts: the module, its reputation and the finding it filed). A family,
 * individual or tester account has no ChildProfile, and before this its
 * portfolio and reputation stayed empty whatever it finished.
 *
 * A learner who does have a ChildProfile (a school pupil, or a family account
 * that went through Cyber Heroes onboarding) also keeps getting the older
 * rows exactly as before: week progress + reputation on the platform Progress
 * spine (reputation lives in Progress.xp, max-merged) and the finding in the
 * tier's own OpsFinding table. Reads merge the two (courseFinish.ts), so
 * nothing filed before the account copy existed is lost.
 *
 * The learner is resolved from the session, so nothing identifying is ever
 * trusted from the client. Only an account holding Cyber Ops can file.
 */

import { auth } from "@/app/lib/auth";
import { holdsCourse } from "@/app/lib/courseHolder";
import { prisma } from "@/app/lib/prisma";
import { upsertProgress, resolveActiveChildProfileId } from "@/app/lib/progressService";
import { rankFor, type RankStatus } from "@/app/lib/opsRank";
import type { OpsSeverity } from "@prisma/client";
import { phaseOfState } from "@/app/operators/range/opsResume";
import { unwrapState } from "@/app/lib/resumePoint";
import { resumePlaceChangedSince } from "@/app/lib/resumePointStamps";
import { listFinishes, mergeOps, recordFinish, type OpsFindingDetail } from "@/app/lib/courseFinish";
import { recordLearningDay } from "@/app/lib/learningDays";

const PRODUCT_SLUG = "cyberstart";

/** The beats the old OpsResume save could hold. */
const RESUMABLE_BEATS = new Set(["lesson", "authorize", "act", "drills", "challenge", "defend"]);
const SEVERITIES = new Set<OpsSeverity>(["LOW", "MEDIUM", "HIGH", "CRITICAL"]);
/** No module awards more reputation than this. */
const REP_CAP = 10_000;

/** The finding a module files, sent from the client at the report beat.
 *  `module` is the learner-facing unit (1-20); it maps to the shared
 *  Progress.week column at the DB boundary below. */
export type FileEngagementInput = {
  module: number;
  callsign: string;
  rep: number;
  flag: string;
  finding: {
    title: string;
    severity: OpsSeverity;
    cvss: string;
    location: string;
    impact: string;
    fix: string;
  };
};

export type FileEngagementResult =
  | { ok: true; totalRep: number; rank: RankStatus }
  | { ok: false; reason: "unauthenticated" | "invalid" | "forbidden" | "error" };

function cleanCallsign(raw: string): string {
  return (typeof raw === "string" ? raw : "").trim().toUpperCase().slice(0, 14) || "OPERATOR";
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

export async function fileEngagement(input: FileEngagementInput): Promise<FileEngagementResult> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return { ok: false, reason: "unauthenticated" };

  if (
    !Number.isInteger(input?.module) ||
    input.module < 1 ||
    input.module > 20 ||
    !input.finding?.title ||
    typeof input.finding.title !== "string" ||
    !SEVERITIES.has(input.finding.severity)
  ) {
    return { ok: false, reason: "invalid" };
  }

  try {
    if (!(await holdsCourse(userId, PRODUCT_SLUG))) return { ok: false, reason: "forbidden" };
    const childProfileId = await resolveActiveChildProfileId(userId);
    const rep = Number.isFinite(input.rep) && input.rep > 0 ? Math.min(Math.trunc(input.rep), REP_CAP) : 0;
    // The learner-facing "module" is stored in the shared Progress.week column.
    const week = input.module;
    const detail: OpsFindingDetail = {
      callsign: cleanCallsign(input.callsign),
      title: text(input.finding.title, 300),
      severity: input.finding.severity,
      cvss: text(input.finding.cvss, 20),
      location: text(input.finding.location, 300),
      impact: text(input.finding.impact, 4000),
      fix: text(input.finding.fix, 4000),
      flag: text(input.flag, 300),
    };

    // 1. The account copy, for every learner, with or without a child
    //    profile, before anything else can stop it: the module is finished,
    //    with its reputation and finding. The certificate counts only these
    //    server records (courseCompletion.ts).
    await recordFinish(userId, "ops", week, childProfileId ?? "", { xp: rep, detail });
    // A filed module is learning done now: this week counts for the weekly
    // streak (never throws).
    await recordLearningDay(userId, "ops", childProfileId ?? "");

    // 2. A learner with a ChildProfile keeps the older rows too, as before.
    if (childProfileId) {
      const prog = await upsertProgress({
        userId,
        childProfileId,
        productSlug: PRODUCT_SLUG,
        week,
        screen: 6, // the six-beat module is fully walked at report
        stars: 3,
        xp: rep,
        completed: true,
      });
      // Progress can only fail on missing CourseContent for the module (the
      // data migration hasn't reached this DB yet); the account copy above
      // stands either way.
      if (prog.ok) {
        const { callsign, title, severity, cvss, location, impact, fix, flag } = detail;
        const row = { callsign, title, severity, cvss, location, impact, fix, flag };
        await prisma.opsFinding.upsert({
          where: { childProfileId_week: { childProfileId, week } },
          create: { childProfileId, week, ...row },
          update: row,
        });
      }
      // The module is finished, so there's nothing left to resume.
      await prisma.opsResume.deleteMany({ where: { childProfileId, week } });
    }

    // 3. Real total reputation across everything this learner has finished.
    const { totalRep } = await readOps(userId, childProfileId);
    return { ok: true, totalRep, rank: rankFor(totalRep) };
  } catch (e) {
    console.error("[ops] filing failed", e);
    return { ok: false, reason: "error" };
  }
}

/** The learner's finished Ops work, from the account and (if any) their ChildProfile. */
async function readOps(userId: string, childProfileId: string | null) {
  const [finishes, findings, progress] = await Promise.all([
    listFinishes(userId, "ops", childProfileId ?? ""),
    childProfileId ? prisma.opsFinding.findMany({ where: { childProfileId }, orderBy: { week: "asc" } }) : Promise.resolve([]),
    childProfileId
      ? prisma.progress.findMany({
          where: { childProfileId, product: { slug: PRODUCT_SLUG } },
          select: { week: true, xp: true, completedAt: true },
        })
      : Promise.resolve([]),
  ]);
  return mergeOps(
    {
      findings,
      progress: progress.map((p) => ({ week: p.week, xp: p.xp, completed: p.completedAt != null })),
    },
    finishes,
  );
}

/** A learner's full Cyber Ops portfolio + standing, for the portfolio page. */
export type OpsPortfolio = {
  callsign: string | null;
  totalRep: number;
  rank: RankStatus;
  completedModules: number;
  findings: {
    module: number;
    title: string;
    severity: OpsSeverity;
    cvss: string;
    location: string;
    impact: string;
    fix: string;
    flag: string;
    filedAt: Date;
  }[];
};

export async function getPortfolio(): Promise<OpsPortfolio | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const m = await readOps(userId, await resolveActiveChildProfileId(userId));
  return {
    callsign: m.callsign,
    totalRep: m.totalRep,
    rank: rankFor(m.totalRep),
    completedModules: m.completedModules,
    findings: m.findings.map((f) => ({
      module: f.module,
      title: f.title,
      severity: f.severity,
      cvss: f.cvss,
      location: f.location,
      impact: f.impact,
      fix: f.fix,
      flag: f.flag,
      filedAt: f.filedAt,
    })),
  };
}

// ---------------------------------------------------------------------------
// Save/resume. A module's place is saved to the learner's account in the
// shared ResumePoint table (course "ops", unit = module number): the exact
// screen, with every answer and pick (see app/operators/range/keep.tsx). It is
// keyed on the signed-in User, so a family account with no learner profile
// saves too. The old OpsResume table (one beat per ChildProfile) is no longer
// written; it is read only as a fallback for a learner who was part-way
// through a module when the new save shipped, and its row is dropped once
// copied across.
// ---------------------------------------------------------------------------

/** The old beat-only save for one module (null if none / not resumable, or
 *  older than the module's last content change, resumePointStamps.ts).
 *  Read once by the play route as the fallback described above. */
export async function getOpsResume(module: number): Promise<{ beat: string; callsign: string | null } | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;
  if (!Number.isInteger(module) || module < 1 || module > 20) return null;

  const childProfileId = await resolveActiveChildProfileId(userId);
  if (!childProfileId) return null;

  const row = await prisma.opsResume.findUnique({
    where: { childProfileId_week: { childProfileId, week: module } },
    select: { beat: true, callsign: true, updatedAt: true },
  });
  if (!row || !RESUMABLE_BEATS.has(row.beat)) return null;
  if (resumePlaceChangedSince("ops", String(module), row.updatedAt)) return null;
  return { beat: row.beat, callsign: row.callsign };
}

/** Forget the old beat-only save for one module, once it has been copied to
 *  the account save (or the learner started the module again), so it can never
 *  bring back a module they have since finished. */
export async function dropOpsResume(module: number): Promise<void> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return;
  if (!Number.isInteger(module) || module < 1 || module > 20) return;
  const childProfileId = await resolveActiveChildProfileId(userId);
  if (!childProfileId) return;
  await prisma.opsResume.deleteMany({ where: { childProfileId, week: module } });
}

/** Every in-progress module for the signed-in learner, for the portfolio's
 *  "Continue where you left off" card: the account saves (newest first), then
 *  any old beat-only saves for modules with no account save. */
export async function getOpsResumes(): Promise<{ module: number; beat: string; label: string | null }[]> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return [];

  const out: { module: number; beat: string; label: string | null }[] = [];
  const seen = new Set<number>();

  const points = await prisma.resumePoint.findMany({
    where: { userId, course: "ops" },
    select: { unit: true, state: true, label: true, updatedAt: true },
    orderBy: { updatedAt: "desc" },
  });
  for (const p of points) {
    // A module changed since its place was saved starts from the top: no card.
    if (resumePlaceChangedSince("ops", p.unit, p.updatedAt)) continue;
    const moduleNo = Number(p.unit);
    const beat = phaseOfState(unwrapState(p.state).state);
    if (!Number.isInteger(moduleNo) || moduleNo < 1 || moduleNo > 20 || !beat || seen.has(moduleNo)) continue;
    seen.add(moduleNo);
    out.push({ module: moduleNo, beat, label: p.label });
  }

  const childProfileId = await resolveActiveChildProfileId(userId);
  if (childProfileId) {
    const rows = await prisma.opsResume.findMany({
      where: { childProfileId },
      select: { week: true, beat: true, updatedAt: true },
      orderBy: { week: "asc" },
    });
    for (const r of rows) {
      if (!RESUMABLE_BEATS.has(r.beat) || seen.has(r.week)) continue;
      if (resumePlaceChangedSince("ops", String(r.week), r.updatedAt)) continue;
      seen.add(r.week);
      out.push({ module: r.week, beat: r.beat, label: null });
    }
  }
  return out;
}
