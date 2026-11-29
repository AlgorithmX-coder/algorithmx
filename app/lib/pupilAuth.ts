import bcrypt from "bcryptjs";
import { prisma } from "@/app/lib/prisma";
import { PICTURE_KEYS, SEQUENCE_LENGTH } from "@/app/lib/pictures";
import { shownNames } from "@/app/lib/pupilName";
import { pupilCourseHomeFor } from "@/app/lib/courseIntent";
import { openOrg } from "@/app/lib/schoolClosed";
import { classWhere, type ClassScope } from "@/app/lib/classScope";
import { PUPIL_LOCK_SEC, RULES, clear, hit, lock, lockedFor, peek, rateKey } from "@/app/lib/rateLimit";

/**
 * Signing a child in without an email address or a typed password.
 *
 * Three taps: the class code off the card on their desk, their own name from
 * the list, and a short sequence of pictures. No email, no spelling, nothing
 * to remember that a six year old cannot hold.
 *
 * THE BROWSER NEVER LEARNS AN EMAIL ADDRESS. Pupil accounts have synthetic
 * ones on a domain that can never receive mail, and nothing here returns one:
 * the client holds a profile id and a picture sequence, and the provider does
 * the rest on the server. That also means a class code cannot be turned into
 * a list of logins.
 *
 * WHAT A CLASS CODE DOES EXPOSE is the first names of the children in that
 * class (with the start of the family name, a letter or as few as tell them apart, only where two
 * share a first name), which is deliberate: the code is printed on cards
 * handed out in the room, and a child has to see their own name to pick it. It is why the code
 * is generated rather than chosen, and why it is 7 characters from a 29
 * letter alphabet rather than the school's name.
 */

/**
 * A class code as it was written down, turned back into a class code.
 *
 * Codes are made as four characters, a hyphen, then three. Somebody
 * retyping one off a whiteboard drops the hyphen or adds a space, and a
 * child who is told their class is ABCDEFG should not be refused for it.
 * The alphabet has no O/0, I/1/l or S/5 in it for the same reason.
 */
export function tidyCode(raw: string): string {
  const c = (raw ?? "").trim().toUpperCase().replace(/[\s_]+/g, "");
  return !c.includes("-") && c.length === 7 ? `${c.slice(0, 4)}-${c.slice(4)}` : c;
}

const isSequence = (seq: unknown): seq is string[] =>
  Array.isArray(seq) &&
  seq.length === SEQUENCE_LENGTH &&
  seq.every((k) => typeof k === "string" && (PICTURE_KEYS as readonly string[]).includes(k));

export interface ClassLookup {
  className: string;
  pupils: { id: string; name: string; colour: string; needsSetup: boolean }[];
}

/**
 * Turn a class code into the names on the cards.
 *
 * Returns nothing for a code that does not exist, a class that has been
 * archived, or a school with no classes. The caller says the same thing in
 * all three cases, because a child does not need to know which it was and a
 * stranger should not be told either.
 */
export async function lookupClass(rawCode: string): Promise<ClassLookup | null> {
  const code = tidyCode(rawCode);
  if (!code || code.length > 16) return null;

  const klass = await prisma.class.findFirst({
    /* A closed school has no classes to find. The child is told the same
       thing as for a wrong code, which is "ask your teacher": a child must
       never be the one told their school's access has ended, and the
       teacher is reading that on their own portal already. */
    where: { code, archivedAt: null, org: openOrg() },
    select: {
      name: true,
      pupils: {
        /* Two Toms in family-name order, so "Tom B" comes before "Tom R". */
        orderBy: [{ name: "asc" }, { familyName: { sort: "asc", nulls: "first" } }],
        select: {
          id: true, name: true, familyName: true, favouriteColour: true, createdAt: true,
          user: { select: { hashedPassword: true } },
        },
      },
    },
  });
  if (!klass) return null;

  /* A first name, or "Tom B" (or "Tom Ba" beside a "Tom Br") when two
     children in this class share one. The family name is read only to take
     that much of it and is never sent whole: this answer goes to whoever
     holds the code. */
  const shown = shownNames(klass.pupils);

  return {
    className: klass.name,
    pupils: klass.pupils.map((p) => ({
      id: p.id,
      name: shown.get(p.id) ?? p.name,
      colour: p.favouriteColour,
      /* First time in, the child chooses their own pictures. After that the
         same three are the only way in. */
      needsSetup: !p.user.hashedPassword,
    })),
  };
}

export type PupilSignIn =
  | { ok: true; userId: string; name: string }
  | { ok: false; reason: "unknown" | "wrong_pictures" | "bad_sequence" | "locked" };

/**
 * Check a child's pictures, or set them the first time.
 *
 * FIRST RUN CLAIMS THE ACCOUNT. A pupil created by a teacher has no password
 * at all, and the first person to sign in as them chooses the pictures. That
 * is the right trade for this age: nothing to distribute, nothing to reset
 * before the lesson can start, and the teacher is standing in the room the
 * first time a class logs in. It does mean a classmate holding the card could
 * claim somebody else's account before they do, which is why a teacher can
 * reset a pupil's pictures and why the class list shows who has signed in.
 */
export async function authorisePupil(
  childProfileId: string,
  sequence: unknown,
  ip = "unknown",
): Promise<PupilSignIn> {
  if (!childProfileId || !isSequence(sequence)) return { ok: false, reason: "bad_sequence" };

  const child = await prisma.childProfile.findFirst({
    /* The class must still be live: an archived class is last year's, and a
       closed school's classes are nobody's. Both are also filtered in
       lookupClass, so this is the second gate on a page left open. */
    where: { id: childProfileId, class: { archivedAt: null, org: openOrg() } },
    select: { name: true, classId: true, user: { select: { id: true, hashedPassword: true } } },
  });
  if (!child) return { ok: false, reason: "unknown" };

  /* Three of twelve pictures is 1,728 sequences, which a script gets
     through in minutes. So one pupil is locked for 15 minutes after five
     wrong goes, and one IP gets a capped number of wrong goes across a
     whole class, which stops the same guessing being spread over every
     name on the card. The class cap is generous because a whole room
     shares one school IP. */
  const failKey = rateKey("pupil-fail", childProfileId);
  const lockKey = rateKey("pupil-lock", childProfileId);
  const classKey = rateKey("pupil-class-fail-ip", `${child.classId ?? "none"}|${ip}`);
  if ((await lockedFor(lockKey, PUPIL_LOCK_SEC)) > 0) return { ok: false, reason: "locked" };
  if (!(await peek(classKey, RULES.pupilClassFailIp)).ok) return { ok: false, reason: "locked" };

  const secret = sequence.join(".");

  if (!child.user.hashedPassword) {
    const hashed = await bcrypt.hash(secret, 10);
    /* Only if it is still unset. Two children racing on the same name would
       otherwise both think they had claimed it. */
    const claimed = await prisma.user.updateMany({
      where: { id: child.user.id, hashedPassword: null },
      data: { hashedPassword: hashed },
    });
    if (claimed.count === 0) return { ok: false, reason: "wrong_pictures" };
    return { ok: true, userId: child.user.id, name: child.name };
  }

  const matches = await bcrypt.compare(secret, child.user.hashedPassword);
  if (!matches) {
    const [mine] = await Promise.all([hit(failKey, RULES.pupilFail), hit(classKey, RULES.pupilClassFailIp)]);
    if (mine.count >= RULES.pupilFail.limit) {
      await lock(lockKey);
      return { ok: false, reason: "locked" };
    }
    return { ok: false, reason: "wrong_pictures" };
  }
  /* Got them right: earlier slips do not carry over to the next lesson. */
  await clear(failKey);
  return { ok: true, userId: child.user.id, name: child.name };
}

/** A teacher clears a child's pictures so they can choose again. The only way
 *  back in for a child who has forgotten them, and it has to be one click in
 *  the middle of a lesson. */
export async function resetPupilPictures(scope: ClassScope, childProfileId: string): Promise<boolean> {
  const child = await prisma.childProfile.findFirst({
    where: { id: childProfileId, class: classWhere(scope) },
    select: { userId: true },
  });
  if (!child) return false;
  /* Stamping the change ends every session already open on the account
     (sessionValidity.ts). Without it, a classmate who had claimed it stayed
     signed in after the reset that was meant to put them out. */
  await prisma.user.update({ where: { id: child.userId }, data: { hashedPassword: null, passwordChangedAt: new Date() } });
  /* "Ask your teacher" is the way out of a lock, so a reset lifts it. */
  await Promise.all([clear(rateKey("pupil-lock", childProfileId)), clear(rateKey("pupil-fail", childProfileId))]);
  return true;
}

/**
 * Where a child goes once they are signed in: the course their own class
 * runs.
 *
 * This was `/cyberhq` for every child, hardcoded in the login. Cyber Heroes
 * is one of FOUR courses a class can be put on, and the other three have
 * their own portals, so a child in a Cyber Explorers class signed in, spent
 * a place off the school's licence, and landed on the Cyber Heroes hub:
 * Heroes stickers, Heroes badges, a Heroes rank, and not one lesson of their
 * own anywhere on the screen.
 *
 * Read fresh on every sign-in, which is what makes a place follow the child
 * (owner decision 2026-11-08). A class moved up to the next course in
 * September changes this answer on its own, with nothing to migrate.
 */
export async function pupilDestination(userId: string): Promise<string> {
  if (!userId) return pupilCourseHomeFor(null);
  const child = await prisma.childProfile.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
    select: { class: { select: { product: { select: { slug: true } } } } },
  });
  /* No class means a child on a family account, or a pupil whose class was
     deleted (the relation is ON DELETE SET NULL by design). Cyber Heroes is
     the right answer for both: it is what a family account buys, and it is
     where a pupil without a class was going anyway. */
  return pupilCourseHomeFor(child?.class?.product.slug ?? null);
}

/**
 * Is this signed-in account a school pupil, rather than a parent's child?
 *
 * The session cannot answer it. The pupil provider puts no marker on the
 * JWT, and adding one would only mark sessions created AFTER the deploy, so
 * every child already signed in would be missed by exactly the control that
 * is meant to protect them.
 *
 * A ChildProfile with a class is the real distinction: a school pupil sits
 * in a class, a parent's child does not. One indexed count, on pages that
 * are already reading the database.
 */
export async function isSchoolPupil(userId: string): Promise<boolean> {
  if (!userId) return false;
  const n = await prisma.childProfile.count({
    where: { userId, classId: { not: null } },
  });
  return n > 0;
}
