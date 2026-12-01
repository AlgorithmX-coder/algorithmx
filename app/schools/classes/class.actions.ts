"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import * as Sentry from "@sentry/nextjs";
import { auth } from "@/app/lib/auth";
import {
  addPupils,
  archiveClass,
  createClass,
  editClass,
  handOverClass,
  getOpenSchoolContext,
  movePupil,
  moveWholeClass,
  removePupil,
  renamePupil,
  unarchiveClass,
  type ClassFailure,
} from "@/app/lib/schoolClasses";
import { resetPupilPictures } from "@/app/lib/pupilAuth";
import { whoAddsPlaces } from "@/app/lib/schoolHead";
import { splitPupilList, unclearLines } from "@/app/lib/pupilName";
import { SCHOOL_WORDS, wordsFor, type SchoolWords } from "@/app/schools/words";

/**
 * Making a class and putting children in it.
 *
 * Every action re-checks the session and the school itself. A server action
 * is a public endpoint whatever renders it, so the gate on the page that
 * draws the button is not a gate on the action behind it. That matters more
 * here than anywhere else in the codebase, because what is behind these is a
 * list of children's names.
 */

export type ActionResult =
  | { ok: true; message?: string }
  /* `repeats`: names already in the class. The screen asks before adding them
     again, because each one spends a place. */
  | { ok: false; error: string; repeats?: string[] };

/**
 * A refused save, turned into something both people can use.
 *
 * The teacher gets a short reference they can quote. We get the same
 * reference as a Sentry tag, so the thing they read off the screen can
 * actually be searched for, which the crash screen's digest could not be.
 *
 * The reference starts with the database's own code (P2024 is "could not
 * get a connection", P2002 is "already exists", P1001 is "cannot reach the
 * server"), so the first half of the diagnosis is on the screen before
 * anyone opens Sentry. Those codes describe the fault, never the data, so
 * no child and no school is named by showing one.
 */
function reportSaveFailure(e: unknown, action: string, extra: Record<string, string>): string {
  const raw = (e as { code?: unknown })?.code;
  const cause = (e as { cause?: { code?: unknown } })?.cause?.code;
  const pick = [raw, cause].find((c) => typeof c === "string" && /^P\d{4}$/.test(c));
  const code = typeof pick === "string" ? pick : "ERR";
  const ref = `${code}-${randomUUID().slice(0, 6).toUpperCase()}`;
  Sentry.captureException(e, { tags: { area: "schools", action, saveRef: ref, dbCode: code }, extra });
  /* Also in the server log, so it is findable without Sentry at all. */
  console.error(`[schools] ${action} refused, ref ${ref}`, e);
  return ref;
}

/** One sentence per failure, in words the person can act on. A raw enum
 *  name in front of a teacher is a support call, and so is a youth
 *  project being told its "class" belongs to another "school". */
function saidFor(w: SchoolWords): Record<ClassFailure, string> {
  return {
    not_a_school: `Your account is not on ${w.an} ${w.noun} with access open.`,
    seats_full: "That would go over your licence.",
    bad_name: `Give the ${w.group} a name, up to 40 characters.`,
    bad_year: `${w.yearLabel} should be a number between 1 and 13.`,
    bad_course: `Pick one of the courses for this ${w.group}.`,
    class_not_found: `That ${w.group} does not exist, or it belongs to another ${w.noun}.`,
    bad_pupil_name: "One of those names is too long.",
    no_pupils: "Type at least one name.",
    repeats: "Some of those are already here.",
  };
}

/* Before we know who is asking there is no vocabulary to use, so the one
   message that fires without a context stays in the default. */
const NOT_A_SCHOOL = saidFor(SCHOOL_WORDS).not_a_school;

export async function createClassAction(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in first." };
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return { ok: false, error: NOT_A_SCHOOL };
  const w = wordsFor(school.kind);

  const rawYear = String(formData.get("yearGroup") ?? "").trim();
  const res = await createClass({
    orgId: school.orgId,
    teacherId: session.user.id,
    name: String(formData.get("name") ?? ""),
    yearGroup: rawYear ? Number(rawYear) : null,
    productId: String(formData.get("productId") ?? ""),
    /* Which course list to check against. An organisation may run Cyber Pro
       and a school may not, and this is a server action, so the picker
       having offered three courses is no guarantee that one of the three
       came back. */
    kind: school.kind,
  });
  if (!res.ok) return { ok: false, error: saidFor(w)[res.error] };

  revalidatePath("/schools/classes");
  return { ok: true, message: `${w.Group} created. The code is ${res.code}.` };
}

export async function addPupilsAction(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in first." };
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return { ok: false, error: NOT_A_SCHOOL };
  const w = wordsFor(school.kind);

  const classId = String(formData.get("classId") ?? "");
  /* One per line, or commas: a teacher pastes from wherever the register
     already lives and should not have to reformat it first. Each one is
     "first name, then family name", split at the first space. */
  const names = splitPupilList(String(formData.get("names") ?? ""));
  const unclear = unclearLines(String(formData.get("names") ?? ""));
  if (unclear.length) {
    return { ok: false, error: `Put one ${w.person} on each line. This line has more than one comma: “${unclear[0].slice(0, 60)}”.` };
  }

  let res: Awaited<ReturnType<typeof addPupils>>;
  try {
    res = await addPupils({ scope: school.scope, classId, pupils: names, allowRepeats: formData.get("allowRepeats") === "yes" });
  } catch (e) {
    /* A refused save must never become the crash screen. It did on
       2026-11-27: the owner pressed Add pupils on prod, the write threw, and
       the error boundary replaced the whole class page, whose only way out
       was the public homepage. A teacher mid-lesson gets a sentence and
       keeps their page. */
    const ref = reportSaveFailure(e, "addPupils", {
      orgId: school.orgId,
      classId,
      asked: String(names.length),
    });
    return {
      ok: false,
      error: `That did not save, and nobody was added, so no places have been used. Try once more. If it happens again, send AlgorithmX this reference: ${ref}.`,
    };
  }
  if (!res.ok) {
    if (res.error === "repeats") return { ok: false, error: saidFor(w).repeats, repeats: res.repeats ?? [] };
    if (res.error === "seats_full") {
      const left = Number(res.detail ?? 0);
      /* One shared pool for every teacher (owner, 2026-11-26), so a teacher
         who runs it dry is pointed at the lead who holds the licence, and
         only the lead is pointed at us. */
      const { ask } = await whoAddsPlaces(school.orgId, session.user.id, w.noun);
      return {
        ok: false,
        error: left > 0
          ? `That is more than the ${left} place${left === 1 ? "" : "s"} left in the ${w.noun}'s shared pool. ${ask}`
          : `Every place in the ${w.noun}'s shared pool is used, so nobody can be added. ${ask}`,
      };
    }
    if (res.error === "bad_pupil_name") {
      return {
        ok: false,
        error: `“${res.detail}” is too long for a ${res.part === "family" ? "family name" : "first name"}. Each part of a name can be up to 30 characters.`,
      };
    }
    return { ok: false, error: saidFor(w)[res.error] };
  }

  revalidatePath("/schools/classes");
  revalidatePath(`/schools/classes/${classId}`);
  return { ok: true, message: `${res.added} ${res.added === 1 ? w.person : w.people} added.` };
}

/**
 * Clear a child's pictures so they can choose again.
 *
 * The only way back in for a child who has forgotten them, and it has to be
 * one click in the middle of a lesson. It is also the mitigation for the
 * first-run claim: a pupil's account is taken by whoever signs in as them
 * first, so a teacher needs to be able to undo that.
 */
export async function resetPicturesAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return;

  const id = String(formData.get("childProfileId") ?? "");
  const classId = String(formData.get("classId") ?? "");
  if (id) await resetPupilPictures(school.scope, id);
  revalidatePath(`/schools/classes/${classId}`);
}

export async function removePupilAction(childProfileId: string, classId: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in first." };
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return { ok: false, error: NOT_A_SCHOOL };
  const w = wordsFor(school.kind);

  try {
    const res = await removePupil(school.scope, String(childProfileId));
    if (!res.ok) return { ok: false, error: `That ${w.person} is not in this ${w.group} any more.` };
    revalidatePath(`/schools/classes/${String(classId)}`);
    revalidatePath("/schools/classes");
    return { ok: true, message: res.placeBack ? "Removed, and the place came back." : "Removed. The place stays used." };
  } catch (e) {
    const ref = reportSaveFailure(e, "removePupil", { orgId: school.orgId, classId: String(classId) });
    return { ok: false, error: `That did not save, so nobody was removed. Reference ${ref}.` };
  }
}

/**
 * Move a pupil to another class in the same school.
 *
 * A plain form post rather than a client component, the same as the two
 * actions above it: a teacher does this a handful of times a year and in a
 * hurry, and a select plus a button needs no JavaScript to work.
 *
 * IT CAN NOW BE REFUSED, which a plain form post has to go out of its way to
 * say. Moving a pupil to a class on a DIFFERENT course spends a second place
 * (owner, 2026-11-09), so a full licence stops the move. A teacher pressing
 * Move and seeing the page come back unchanged, with nothing said, would
 * conclude the product was broken, so the outcome comes back on the query
 * string and the page says what happened.
 */
export async function movePupilAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return;

  const childProfileId = String(formData.get("childProfileId") ?? "");
  const toClassId = String(formData.get("toClassId") ?? "");
  const fromClassId = String(formData.get("classId") ?? "");

  let outcome: string | null = null;
  if (childProfileId && toClassId) {
    const res = await movePupil({ scope: school.scope, childProfileId, toClassId });
    if (!res.ok) {
      outcome = res.error === "seats_full" ? `full&left=${res.detail ?? 0}` : "failed";
    } else if (res.placeSpent) {
      outcome = "spent";
    }
  }

  /* Both ends change: one loses a row, the other gains one. */
  revalidatePath(`/schools/classes/${fromClassId}`);
  revalidatePath(`/schools/classes/${toClassId}`);
  revalidatePath("/schools/classes");

  /* Outside any try/catch, because redirect() works by throwing. */
  if (outcome) redirect(`/schools/classes/${fromClassId}?move=${outcome}`);
}

/**
 * End a class's year, and put one back.
 *
 * The one job September needs and the product could not do. The schema has
 * carried `archivedAt` since the places ledger landed, the overview counts
 * places sitting in archived classes, and nothing anywhere could set it, so
 * a school reaching the end of its first year had no way to roll over.
 *
 * Plain form posts, like the three above: a teacher does this once a year,
 * and a button that works without JavaScript is the right button for a
 * school network.
 */
export async function archiveClassAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return;

  const classId = String(formData.get("classId") ?? "");
  if (classId) await archiveClass({ scope: school.scope, classId });
  revalidatePath(`/schools/classes/${classId}`);
  revalidatePath("/schools/classes");
  revalidatePath("/schools/overview");
}

export async function unarchiveClassAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return;

  const classId = String(formData.get("classId") ?? "");
  if (classId) await unarchiveClass({ scope: school.scope, classId });
  revalidatePath(`/schools/classes/${classId}`);
  revalidatePath("/schools/classes");
  revalidatePath("/schools/overview");
}

/**
 * Move a whole class on to another course, in one press.
 *
 * September, and the one thing the per-pupil dropdown could not do without
 * thirty separate decisions. The price is on the screen before the press
 * (see `planWholeClassMove`) and the move itself is all or nothing, so a
 * school cannot end up with half a year group on a course it has paid for
 * and half on one it has not.
 *
 * On success it lands the teacher on the DESTINATION class, which is where
 * the children now are and the only screen that proves it worked.
 */
export async function moveWholeClassAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return;

  const fromClassId = String(formData.get("classId") ?? "");
  const toClassId = String(formData.get("toClassId") ?? "");
  if (!fromClassId || !toClassId) return;

  const res = await moveWholeClass({ scope: school.scope, fromClassId, toClassId });

  revalidatePath(`/schools/classes/${fromClassId}`);
  revalidatePath(`/schools/classes/${toClassId}`);
  revalidatePath("/schools/classes");
  revalidatePath("/schools/overview");

  /* Outside any try/catch, because redirect() works by throwing. */
  if (!res.ok) {
    const why = res.error === "seats_full" ? `full&left=${res.detail ?? 0}` : "failed";
    redirect(`/schools/classes/${fromClassId}?bulk=${why}`);
  }
  /* Sent to a colleague's class: this teacher cannot open it, so they stay
     where they are and are told. */
  const theirs = !school.isHead && res.toTeacherId !== session.user.id;
  redirect(
    theirs
      ? `/schools/classes/${fromClassId}?sent=${res.moved}&spent=${res.placesSpent}`
      : `/schools/classes/${toClassId}?moved=${res.moved}&spent=${res.placesSpent}`,
  );
}

/** Hand a class to a colleague. Afterwards a teacher can no longer open it, so
 *  they land back on their own list; a head stays on the class. */
export async function handOverClassAction(formData: FormData): Promise<void> {
  const session = await auth();
  if (!session?.user?.id) return;
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return;

  const classId = String(formData.get("classId") ?? "");
  const toUserId = String(formData.get("toUserId") ?? "");
  if (!classId || !toUserId) return;
  const res = await handOverClass({ scope: school.scope, classId, toUserId });

  revalidatePath(`/schools/classes/${classId}`);
  revalidatePath("/schools/classes");
  revalidatePath("/schools/overview");
  redirect(school.isHead || !res.ok ? `/schools/classes/${classId}?handed=${res.ok ? "yes" : "no"}` : "/schools/classes?handed=yes");
}

/** Correct a pupil's name. */
export async function renamePupilAction(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in first." };
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return { ok: false, error: NOT_A_SCHOOL };
  const w = wordsFor(school.kind);

  const res = await renamePupil({
    scope: school.scope,
    childProfileId: String(formData.get("childProfileId") ?? ""),
    name: String(formData.get("name") ?? ""),
    familyName: String(formData.get("familyName") ?? "") || null,
  });
  if (!res.ok) {
    return {
      ok: false,
      error: res.error === "bad_pupil_name"
        ? "Give a first name. Each part of a name can be up to 30 characters."
        : `That ${w.person} is not in this ${w.group} any more.`,
    };
  }
  revalidatePath(`/schools/classes/${String(formData.get("classId") ?? "")}`);
  return { ok: true };
}

/** Change a class's name and year. */
export async function editClassAction(formData: FormData): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user?.id) return { ok: false, error: "Sign in first." };
  const school = await getOpenSchoolContext(session.user.id);
  if (!school) return { ok: false, error: NOT_A_SCHOOL };
  const w = wordsFor(school.kind);

  const classId = String(formData.get("classId") ?? "");
  const rawYear = String(formData.get("yearGroup") ?? "").trim();
  const res = await editClass({
    scope: school.scope,
    classId,
    name: String(formData.get("name") ?? ""),
    yearGroup: rawYear ? Number(rawYear) : null,
  });
  if (!res.ok) return { ok: false, error: saidFor(w)[res.error] };
  revalidatePath(`/schools/classes/${classId}`);
  revalidatePath("/schools/classes");
  revalidatePath("/schools/overview");
  return { ok: true, message: "Saved." };
}
