import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/app/lib/prisma";
import { unwrapState } from "@/app/lib/resumePoint";
import { DESK_UNIT, LAST_UNIT, cleanPos, type LastAt, type Places, type Pos } from "@/app/desk-ready/learn/deskSync";

/* Server-side progress for Desk Ready, the same shape and spirit as Cyber
 * Pro's (proProgress.ts): the client keeps localStorage as its primary
 * store and treats this as an additive, best-effort sync, so every function
 * here swallows errors and degrades to "no server progress". A missing
 * table (before its migration deploys) or a passing DB fault can never
 * break the course, only pause cross-device sync. */

/* Ids look like "m5t2" (a lesson) or "m5j1" (an office job), or "finalj1"
 * (the final task, Monday morning at the desk), or "m5done" (a module
 * finished: its wrap up reached, app/desk-ready/deskCourse.ts); the module
 * is the part before the t, the j or "done". */
export const DESK_ITEM = /^(?:(m(1[0-3]|[0-9])|final)[tj][0-9]{1,2}|m(1[0-3]|[0-9])done)$/;
export const moduleOfItem = (itemId: string) => itemId.replace(/(?:[tj][0-9]+|done)$/, "");

/* An office record is capped well above any real job (a job seeds a few
 * KB), so a client can't park a huge blob in the table. */
export const DESK_OFFICE_MAX_BYTES = 200_000;

/** The lesson and job ids this user has finished. */
export async function getDeskDone(userId: string): Promise<string[]> {
  if (!userId) return [];
  try {
    const rows = await prisma.deskProgress.findMany({ where: { userId }, select: { itemId: true } });
    return rows.map((r) => r.itemId);
  } catch {
    return [];
  }
}

/** Mark lessons or jobs finished (idempotent; the first finish date stays). */
export async function markDeskDone(userId: string, itemIds: string[]): Promise<boolean> {
  const ids = [...new Set(itemIds)].filter((id) => DESK_ITEM.test(id));
  if (!userId || ids.length === 0) return false;
  try {
    await prisma.$transaction(
      ids.map((itemId) =>
        prisma.deskProgress.upsert({
          where: { userId_itemId: { userId, itemId } },
          update: {},
          create: { userId, itemId, moduleId: moduleOfItem(itemId) },
        }),
      ),
    );
    return true;
  } catch {
    return false;
  }
}

/* "Start the whole course again" leaves one marker row, "reset:<ISO time>",
 * in place of everything the learner had finished. Each browser remembers
 * the last marker it saw; one that meets a newer marker knows its own copy
 * of the progress is out of date and drops it instead of sending it back.
 * DESK_ITEM refuses these ids, so a client can never store one. */
export const RESET_PREFIX = "reset:";
export const isResetId = (id: string) => id.startsWith(RESET_PREFIX);
export const resetIdAt = (when: Date) => `${RESET_PREFIX}${when.toISOString()}`;

/** Forget everything this user has finished, and their place in every
 *  module, leaving one reset marker. Returns the marker, or null if the
 *  database could not do it. */
export async function resetDeskDone(userId: string, when: Date = new Date()): Promise<string | null> {
  if (!userId) return null;
  const itemId = resetIdAt(when);
  try {
    await prisma.$transaction([
      prisma.deskProgress.deleteMany({ where: { userId } }),
      prisma.resumePoint.deleteMany({ where: { userId, course: DESK_COURSE } }),
      prisma.deskProgress.create({ data: { userId, itemId, moduleId: "reset" } }),
    ]);
    return itemId;
  } catch {
    return null;
  }
}

/** A job's saved office, with when it was last saved, or null. */
export async function getDeskOffice(userId: string, jobId: string): Promise<{ state: unknown; updatedAt: Date } | null> {
  if (!userId || !DESK_ITEM.test(jobId)) return null;
  try {
    const row = await prisma.deskOffice.findUnique({ where: { userId_jobId: { userId, jobId } }, select: { state: true, updatedAt: true } });
    return row ?? null;
  } catch {
    return null;
  }
}

/** Save a job's office, replacing what was there. */
export async function saveDeskOffice(userId: string, jobId: string, state: Prisma.InputJsonValue): Promise<boolean> {
  if (!userId || !DESK_ITEM.test(jobId)) return false;
  try {
    await prisma.deskOffice.upsert({ where: { userId_jobId: { userId, jobId } }, update: { state }, create: { userId, jobId, state } });
    return true;
  } catch {
    return false;
  }
}

/** Forget a job's office ("Start the job again"). */
export async function clearDeskOffice(userId: string, jobId: string): Promise<boolean> {
  if (!userId || !DESK_ITEM.test(jobId)) return false;
  try {
    await prisma.deskOffice.deleteMany({ where: { userId, jobId } });
    return true;
  } catch {
    return false;
  }
}

/* ── the place in each module ─────────────────────────────────────────
 * Desk Ready's place in each rebuilt module and the module last in live in
 * the shared ResumePoint table, under the course "desk-ready": one row per
 * module ("m5", state { beat, reached }) and one row "last" (state { id }),
 * each wrapped { __rp: 1, at, s } like every other ResumePoint row. Only
 * this file writes them (through /api/desk/progress), because the merge is
 * Desk Ready's own: the furthest beat reached is never lowered, and the
 * beat to reopen is the newest (learn/deskSync.ts). */

export const DESK_COURSE = "desk-ready";

/* A browser clock running fast must not pin a place for ever: a time more
 * than five minutes ahead of the server counts as now. */
const SKEW_MS = 5 * 60_000;
export const clampAt = (at: number, now: number = Date.now()) => (Number.isFinite(at) && at > 0 ? Math.min(Math.floor(at), now + SKEW_MS) : now);

/** This user's places, or null if the database could not be read (the
 *  client then keeps its own copy as it is). */
export async function getDeskPlaces(userId: string): Promise<Places | null> {
  if (!userId) return { positions: {}, last: null };
  try {
    const rows = await prisma.resumePoint.findMany({ where: { userId, course: DESK_COURSE }, select: { unit: true, state: true } });
    const positions: Record<string, Pos> = {};
    let last: LastAt | null = null;
    for (const row of rows) {
      const { state, at } = unwrapState(row.state);
      if (row.unit === LAST_UNIT) {
        const id = (state as { id?: unknown } | null)?.id;
        if (typeof id === "string" && DESK_UNIT.test(id)) last = { id, at };
      } else if (DESK_UNIT.test(row.unit)) {
        const p = cleanPos({ ...(state as object), at });
        if (p) positions[row.unit] = p;
      }
    }
    return { positions, last };
  } catch {
    return null;
  }
}

/* The stored row's own values, inside an ON CONFLICT update. A value that
 * is missing or not a number counts as 0. */
const OLD_AT = Prisma.sql`(CASE WHEN jsonb_typeof("ResumePoint"."state"->'at') = 'number' THEN ("ResumePoint"."state"->>'at')::numeric ELSE 0 END)`;
const OLD_BEAT = Prisma.sql`(CASE WHEN jsonb_typeof("ResumePoint"."state"->'s'->'beat') = 'number' THEN ("ResumePoint"."state"->'s'->>'beat')::numeric ELSE 0 END)`;
const OLD_REACHED = Prisma.sql`(CASE WHEN jsonb_typeof("ResumePoint"."state"->'s'->'reached') = 'number' THEN ("ResumePoint"."state"->'s'->>'reached')::numeric ELSE 0 END)`;

/** Save places and the module last in. Each is ONE statement, so two saves
 *  arriving together (two tabs, a retry and a closing-tab save) can never
 *  undo each other: the stored row is locked by ON CONFLICT and merged in
 *  place. Positions: the furthest reached is kept, the newer beat wins.
 *  Last: the newer wins. */
export async function saveDeskPlaces(userId: string, positions: (Pos & { mod: string })[], last: LastAt | null, now: number = Date.now()): Promise<boolean> {
  if (!userId) return false;
  const writes = [];
  for (const p of positions) {
    if (!DESK_UNIT.test(p.mod)) continue;
    const at = clampAt(p.at, now);
    const value = JSON.stringify({ __rp: 1, at, s: { beat: p.beat, reached: Math.max(p.reached, p.beat) } });
    writes.push(prisma.$executeRaw`
      INSERT INTO "ResumePoint" ("id", "userId", "course", "unit", "state", "label", "updatedAt")
      VALUES (${randomUUID()}, ${userId}, ${DESK_COURSE}, ${p.mod}, ${value}::jsonb, NULL, NOW())
      ON CONFLICT ("userId", "course", "unit") DO UPDATE SET
        "state" = jsonb_build_object(
          '__rp', 1,
          'at', GREATEST(${OLD_AT}, ${at}::numeric),
          's', jsonb_build_object(
            'beat', CASE WHEN ${at}::numeric >= ${OLD_AT} THEN ${p.beat}::numeric ELSE ${OLD_BEAT} END,
            'reached', GREATEST(${OLD_REACHED}, ${Math.max(p.reached, p.beat)}::numeric))),
        "updatedAt" = NOW()
    `);
  }
  if (last && DESK_UNIT.test(last.id)) {
    const at = clampAt(last.at, now);
    const value = JSON.stringify({ __rp: 1, at, s: { id: last.id } });
    writes.push(prisma.$executeRaw`
      INSERT INTO "ResumePoint" ("id", "userId", "course", "unit", "state", "label", "updatedAt")
      VALUES (${randomUUID()}, ${userId}, ${DESK_COURSE}, ${LAST_UNIT}, ${value}::jsonb, NULL, NOW())
      ON CONFLICT ("userId", "course", "unit") DO UPDATE SET "state" = EXCLUDED."state", "updatedAt" = NOW()
        WHERE ${OLD_AT} <= ${at}::numeric
    `);
  }
  if (writes.length === 0) return true;
  try {
    await prisma.$transaction(writes);
    return true;
  } catch {
    return false;
  }
}
