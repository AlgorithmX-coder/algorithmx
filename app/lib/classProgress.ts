import { prisma } from "@/app/lib/prisma";
import { courseName } from "@/app/lib/schoolPlaces";
import { classWhere, type ClassScope } from "@/app/lib/classScope";
import { fullName } from "@/app/lib/pupilName";
import { isProCourseFinished } from "@/app/pro/learn/proCourse";
import { extensionsDoneByPupil } from "@/app/lib/opsExtensions";
import { EXTENSION_MODULES } from "@/app/operators/range/extensions";
import { extensionsDoneByUser } from "@/app/lib/proExtensions";
import { EXTENSIONS as PRO_EXTENSIONS } from "@/app/pro/extensions";
import { explorersExtensionsByPupil } from "@/app/lib/explorersExtensions";
import { EXTENSION_CASES as EXPLORERS_EXTENSION_CASES, caseLabel } from "@/app/explorers/extensions";
import { heroesExtensionsDoneByPupil } from "@/app/lib/heroesExtensions";
import { EXTENSION_WEEKS as HEROES_EXTENSION_WEEKS } from "@/app/lesson/extensions";

/**
 * How a class is getting on.
 *
 * THE OWNERSHIP RULE IS THE WHOLE POINT OF THIS FILE. `progressService` has
 * exactly one: the parent owns the child. A teacher reading a pupil's
 * progress fails that outright, so this is the second rule, and it is the
 * only thing standing between one school and another school's children.
 *
 * It is written one way and only one way: every query filters on
 * `class: { orgId }`, in the same query rather than after it, with the orgId
 * coming from the signed-in teacher's own membership. There is no code path
 * here that takes a class id and trusts it. A class id from another school
 * returns nothing, which is also the truth from this teacher's point of view.
 *
 * It is READ ONLY. A teacher can see how a child is doing and cannot change
 * it. Writing progress stays where it was, behind the parent-owns-child rule,
 * because a pupil owns their own profile and writes their own progress.
 */

/* No hardcoded product any more. A class carries the course it runs, and the
   weeks and progress are read against THAT course: a year 8 class on Cyber
   Explorers must not be scored against Cyber Heroes' twenty weeks. */

/* Cyber Pro, the one school-side course whose progress is not weeks. */
const PRO_SLUG = "cyberstart-pro";
/* Cyber Ops ("cyberstart" for historical reasons), the course with optional
   Extensions. */
const OPS_SLUG = "cyberstart";
/* Cyber Explorers, whose optional Extensions follow a CASE, not a module. */
const EXPLORERS_SLUG = "cyberexplorers";

export type PupilState = "not_started" | "in_progress" | "done";

export interface PupilProgress {
  id: string;
  /** First name. What a child is called on their own screens. */
  name: string;
  /** Family name, when the teacher gave one. Teacher-facing only: never
   *  send it to a child's screen or print it on a card (pupilName.ts). */
  familyName: string | null;
  /** When they were added, which is what numbers two of the same name. */
  createdAt: Date;
  /** Has ever signed in or done any work, so removing them keeps the place. */
  hasBeenIn: boolean;
  /** First name and family name, for the teacher's own screens. */
  fullName: string;
  /** Null until the child has chosen their pictures. */
  signedIn: boolean;
  weeksComplete: number;
  totalStars: number;
  /** One entry per week of the course, in order. */
  weeks: { week: number; state: PupilState; stars: number }[];
  /** The furthest week they have touched, for the "where are they" column. */
  currentWeek: number | null;
  lastSeen: Date | null;
  /**
   * Cyber Pro only, and the reason Pro can be offered to an organisation at
   * all. Pro does not keep progress in `Progress` by week; it keeps a row per
   * completed TOPIC in `ProProgress`, against the learner's user rather than
   * their profile. Read against the week table it looks like nothing has
   * happened, which is exactly what this screen used to show: every learner
   * in a Pro group "not started" for ever, whatever they did.
   *
   * There is no module-level figure here on purpose. A module is complete
   * when all its topics are, and the list of topics per module lives in the
   * Pro lesson manifests, which import client components and so cannot be
   * read from a server module. `modules` is therefore modules TOUCHED, which
   * is true, rather than modules finished, which would be a guess.
   *
   * `finished` is the whole course done, against the shared list of topic
   * ids (app/pro/learn/proCourse.ts, plain data), the same test the
   * certificate uses, so a teacher is offered a certificate exactly when
   * there is one.
   */
  pro?: { topics: number; modules: number; finished: boolean };
  /**
   * Cyber Ops, Cyber Pro and Cyber Explorers: the modules (Explorers: cases)
   * whose optional Extension this pupil
   * has finished, lowest first. Extensions are extra practice after a module
   * and never count towards the weeks, topics, rank, readiness or the
   * certificate, so they are shown beside those figures, never added to them.
   * Cyber Heroes: the WEEKS whose optional extension this pupil finished.
   */
  extensions?: number[];
}

export interface ClassProgress {
  className: string;
  /** Whoever owns the class. */
  teacherId: string;
  yearGroup: number | null;
  code: string;
  /** The course this class runs, which is what its pupils are entitled to. */
  courseName: string;
  courseSlug: string;
  weeksCount: number;
  /**
   * False for Cyber Pro, whose progress is topics rather than weeks. The
   * screen reads this to decide whether a row of week pips means anything:
   * drawn for a Pro group they would all be empty for ever.
   */
  tracksWeeks: boolean;
  /** Cyber Ops and Cyber Pro: the modules that have an Extension, so the
   *  screen can say who finished which (Cyber Heroes: the weeks that have
   *  one). Empty for every other course. */
  extensionModules: number[];
  /** How each of those is named to staff, where it is not "Module N"
   *  (Cyber Explorers: "Case 001"; Cyber Heroes: "Week 1"). Absent means
   *  "Module N". */
  extensionLabels?: Record<number, string>;
  pupils: PupilProgress[];
  /** Set once the year has been ended. The page goes read-only: an
   *  archived class is filtered out of both pupil sign-in gates, so its
   *  children cannot get in and its code no longer works. */
  archivedAt: Date | null;
  /** When the class was made, which is the only honest "ran from" date we
   *  hold. The end-of-course report says over what period the work
   *  happened, and a made-up start date would be worse than none. */
  startedOn: Date;
  /** The three numbers a teacher actually scans for. */
  notStarted: number;
  inProgress: number;
  finished: number;
}

/**
 * Everything a teacher needs about one class, or null if that class is not
 * theirs. The scope must come from the caller's own membership, never from the
 * request.
 */
export async function getClassProgress(scope: ClassScope, classId: string): Promise<ClassProgress | null> {
  const klass = await prisma.class.findFirst({
    /* Scoped in the query, not checked after it. Archived classes ARE
       returned: the whole reason a class is archived rather than deleted
       is that last year's progress stays attached to something, and
       refusing to read one made that promise unkeepable. The page shows
       it read-only. */
    where: { id: classId, ...classWhere(scope) },
    select: {
      name: true, yearGroup: true, code: true, archivedAt: true, createdAt: true, teacherId: true,
      product: { select: { id: true, slug: true, name: true, weeksCount: true } },
      pupils: {
        orderBy: [{ name: "asc" }, { familyName: { sort: "asc", nulls: "first" } }],
        /* The user id as well as the hash, because Cyber Pro keys its
           progress on the user rather than the profile. */
        select: { id: true, name: true, familyName: true, createdAt: true, user: { select: { id: true, hashedPassword: true, lastSignInAt: true } } },
      },
    },
  });
  if (!klass) return null;

  const weeksCount = klass.product.weeksCount || 20;
  const isPro = klass.product.slug === PRO_SLUG;

  /* Cyber Pro's own progress, for an organisation running it as a group.
     Topics completed and modules touched, per learner. */
  const proByUser = new Map<string, { topics: number; modules: Set<string>; ids: Set<string>; last: Date | null }>();
  /* The optional module Extensions each learner has finished, for the same
     learners (already scoped to this organisation's class above). */
  let extByUser = new Map<string, number[]>();
  if (isPro) {
    const userIds = klass.pupils.map((p) => p.user.id);
    extByUser = await extensionsDoneByUser(userIds);
    const proRows = userIds.length
      ? await prisma.proProgress.findMany({
          where: { userId: { in: userIds } },
          select: { userId: true, moduleId: true, topicId: true, completedAt: true },
        })
      : [];
    for (const r of proRows) {
      const got = proByUser.get(r.userId) ?? { topics: 0, modules: new Set<string>(), ids: new Set<string>(), last: null };
      got.topics += 1;
      got.modules.add(r.moduleId);
      got.ids.add(r.topicId);
      if (!got.last || r.completedAt > got.last) got.last = r.completedAt;
      proByUser.set(r.userId, got);
    }
  }

  /* Cyber Ops' optional Extensions, per pupil: written by the pupil's own
     account against their own profile (opsExtensions.ts). The pupils here are
     already this school's, from the scoped query above. */
  const isOps = klass.product.slug === OPS_SLUG;
  const extByPupil = isOps
    ? await extensionsDoneByPupil(klass.pupils.map((p) => ({ childProfileId: p.id, userId: p.user.id })))
    : new Map<string, { unit: number; completedAt: Date }[]>();
  /* Cyber Explorers' optional case Extensions, per pupil, the same way. */
  const isExplorers = klass.product.slug === EXPLORERS_SLUG;
  const explorersExtByPupil = isExplorers
    ? await explorersExtensionsByPupil(klass.pupils.map((p) => ({ childProfileId: p.id, userId: p.user.id })))
    : new Map<string, number[]>();

  /* Cyber Heroes' optional week extensions ("Power-Ups"), per pupil, the same
     way: the pupil's own account, their own profile (heroesExtensions.ts). */
  const isHeroes = klass.product.slug === "cyber-heroes";
  const heroesExtByPupil = isHeroes
    ? await heroesExtensionsDoneByPupil(klass.pupils.map((p) => ({ childProfileId: p.id, userId: p.user.id })))
    : new Map<string, { unit: number; completedAt: Date }[]>();

  const ids = klass.pupils.map((p) => p.id);
  const rows = ids.length
    ? await prisma.progress.findMany({
        /* scoped again through the relation, so even a stale id list cannot
           reach another school's rows */
        where: {
          childProfileId: { in: ids },
          childProfile: { class: { orgId: scope.orgId } },
          productId: klass.product.id,
        },
        select: { childProfileId: true, week: true, stars: true, completedAt: true, updatedAt: true },
      })
    : [];

  const byChild = new Map<string, Map<number, { stars: number; completedAt: Date | null; updatedAt: Date }>>();
  for (const id of ids) byChild.set(id, new Map());
  for (const r of rows) {
    byChild.get(r.childProfileId)?.set(r.week, {
      stars: r.stars, completedAt: r.completedAt, updatedAt: r.updatedAt,
    });
  }

  const pupils: PupilProgress[] = klass.pupils.map((p) => {
    const mine = byChild.get(p.id) ?? new Map();
    const weeks: PupilProgress["weeks"] = [];
    let weeksComplete = 0;
    let totalStars = 0;
    let currentWeek: number | null = null;
    let lastSeen: Date | null = null;

    for (let w = 1; w <= weeksCount; w++) {
      const row = mine.get(w);
      const state: PupilState = !row ? "not_started" : row.completedAt ? "done" : "in_progress";
      if (state === "done") weeksComplete++;
      if (row) {
        totalStars += row.stars;
        currentWeek = w;
        if (!lastSeen || row.updatedAt > lastSeen) lastSeen = row.updatedAt;
      }
      weeks.push({ week: w, state, stars: row?.stars ?? 0 });
    }

    const minePro = isPro ? proByUser.get(p.user.id) : undefined;

    return {
      id: p.id,
      name: p.name,
      familyName: p.familyName,
      createdAt: p.createdAt,
      hasBeenIn: Boolean(p.user.hashedPassword || p.user.lastSignInAt) || mine.size > 0,
      fullName: fullName(p),
      signedIn: Boolean(p.user.hashedPassword),
      weeksComplete,
      totalStars,
      /* No pips for a Pro group: they would all be empty for ever, because
         Pro writes nothing to the week table. */
      weeks: isPro ? [] : weeks,
      currentWeek,
      lastSeen: isPro ? minePro?.last ?? null : lastSeen,
      ...(isPro
        ? { pro: { topics: minePro?.topics ?? 0, modules: minePro?.modules.size ?? 0, finished: minePro ? isProCourseFinished(minePro.ids) : false }, extensions: extByUser.get(p.user.id) ?? [] }
        : {}),
      ...(isOps ? { extensions: (extByPupil.get(p.id) ?? []).map((e) => e.unit) } : {}),
      ...(isExplorers ? { extensions: explorersExtByPupil.get(p.id) ?? [] } : {}),
      ...(isHeroes ? { extensions: (heroesExtByPupil.get(p.id) ?? []).map((e) => e.unit) } : {}),
    };
  });

  /* "Started" and "finished" mean different things on Cyber Pro, so they are
     asked rather than assumed. Read the week fields on a Pro group and every
     learner looks untouched, which is the bug this whole branch exists to
     stop. Finishing cannot be known for Pro at all, because that needs the
     topic list per module, so nobody is ever counted finished rather than
     being counted wrongly. */
  const started = (p: PupilProgress) =>
    isPro ? (p.pro?.topics ?? 0) > 0 : p.currentWeek !== null;
  const finishedAll = (p: PupilProgress) => !isPro && p.weeksComplete >= weeksCount;
  const amountDone = (p: PupilProgress) => (isPro ? p.pro?.topics ?? 0 : p.weeksComplete);

  /* Sorted by who needs the teacher, not alphabetically. A register is in
     name order; this is a list of who to go and stand next to. Never started
     first, then stuck part-way, then finished, and inside each group the
     child who has done least. */
  const rank = (p: PupilProgress) =>
    !p.signedIn ? 0 : !started(p) ? 1 : !finishedAll(p) ? 2 : 3;
  pupils.sort((a, b) => rank(a) - rank(b) || amountDone(a) - amountDone(b) || a.fullName.localeCompare(b.fullName));

  return {
    className: klass.name,
    teacherId: klass.teacherId,
    yearGroup: klass.yearGroup,
    archivedAt: klass.archivedAt,
    startedOn: klass.createdAt,
    code: klass.code,
    courseName: courseName(klass.product.slug, klass.product.name),
    courseSlug: klass.product.slug,
    weeksCount,
    tracksWeeks: !isPro,
    extensionModules: isOps ? [...EXTENSION_MODULES] : isPro ? [...PRO_EXTENSIONS.keys()].sort((a, b) => a - b) : isExplorers ? [...EXPLORERS_EXTENSION_CASES] : isHeroes ? [...HEROES_EXTENSION_WEEKS] : [],
    ...(isExplorers ? { extensionLabels: Object.fromEntries(EXPLORERS_EXTENSION_CASES.map((n) => [n, caseLabel(n)])) } : {}),
    ...(isHeroes ? { extensionLabels: Object.fromEntries(HEROES_EXTENSION_WEEKS.map((n) => [n, `Week ${n}`])) } : {}),
    pupils,
    notStarted: pupils.filter((p) => !started(p)).length,
    inProgress: pupils.filter((p) => started(p) && !finishedAll(p)).length,
    finished: pupils.filter(finishedAll).length,
  };
}
