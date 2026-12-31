import { NextRequest } from "next/server";
import { auth } from "@/app/lib/auth";
import { holdsCourse, NOT_YOUR_COURSE } from "@/app/lib/courseHolder";
import { prisma } from "@/app/lib/prisma";
import { hasNotes, MAX_NOTES, NOTES_FULL, toNoteRow, type NotesCourse } from "@/app/ai-fluent/notes/notes";
import { CreateNote, RemoveNote, UpdateNote } from "@/app/ai-fluent/notes/schemas";
import { fluentEdition } from "@/app/lib/aiCleared";
import { moduleAllowed } from "@/app/lib/fluentLibrary";

/* GET    /api/ai-fluent/notes                      the learner's notes, newest first
 * POST   /api/ai-fluent/notes  { body, title?, module?, source? }
 * PATCH  /api/ai-fluent/notes  { id, body, title? }
 * DELETE /api/ai-fluent/notes  { id }
 * The learner's own notes on AI Fluent (UAT 12-14). Signed in only, and
 * every query names the signed-in learner, so a note is only ever read,
 * changed or deleted by the person who wrote it. Plain text, capped in
 * size and number (notes.ts).
 *
 * ?course=cyber-awareness reads and saves the learner's Cyber Awareness
 * notes instead (UAT 12-22), on that enrolment; without it, AI Fluent's,
 * as before. A note is changed or deleted by its id and its writer alone.
 *
 * Writing a note, new or changed, is for someone who holds the course.
 * Reading and deleting your own notes needs only a sign-in. */

const COLUMNS = { id: true, module: true, title: true, body: true, source: true, createdAt: true, updatedAt: true } as const;

async function learner() {
  const session = await auth();
  return session?.user?.id ?? null;
}

/* Whose notes: the course named, AI Fluent when none is; null for a
 * course without notes. */
function notesCourse(req: Request): NotesCourse | null {
  const c = new URL(req.url).searchParams.get("course");
  if (c === null) return "ai-fluent";
  return hasNotes(c) ? c : null;
}

/* The learner's enrolment on that course: notes belong to it as well as to them. */
async function courseEnrolmentId(userId: string, course: NotesCourse): Promise<string | null> {
  const e = await prisma.enrolment.findFirst({ where: { userId, product: { slug: course } }, select: { id: true } });
  return e?.id ?? null;
}

/* The enrolment and its edition, for the module check (only AI Fluent has editions). */
async function courseEdition(userId: string, course: NotesCourse): Promise<{ id: string | null; edition: number }> {
  if (course === "ai-fluent") return fluentEdition(userId);
  return { id: await courseEnrolmentId(userId, course), edition: 1 };
}

const signIn = () => Response.json({ error: "Sign in first." }, { status: 401 });
const bad = () => Response.json({ error: "Bad request." }, { status: 400 });
const noEnrolment = () => Response.json({ error: "No enrolment." }, { status: 403 });
const notHeld = () => Response.json({ error: NOT_YOUR_COURSE }, { status: 403 });
const notFound = () => Response.json({ error: "Not found." }, { status: 404 });

export async function GET(req: NextRequest) {
  const userId = await learner();
  if (!userId) return signIn();
  const course = notesCourse(req);
  if (!course) return bad();
  const enrolmentId = await courseEnrolmentId(userId, course);
  if (!enrolmentId) return noEnrolment();
  const rows = await prisma.fluentNote.findMany({ where: { userId, enrolmentId }, orderBy: { createdAt: "desc" }, take: MAX_NOTES, select: COLUMNS });
  return Response.json({ notes: rows.map(toNoteRow) });
}

export async function POST(req: NextRequest) {
  const userId = await learner();
  if (!userId) return signIn();
  const course = notesCourse(req);
  if (!course) return bad();
  const parsed = CreateNote.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad();
  if (!(await holdsCourse(userId, course))) return notHeld();
  const { id: enrolmentId, edition } = await courseEdition(userId, course);
  if (!enrolmentId) return noEnrolment();
  const b = parsed.data;
  /* A note on a module only for a module of the course (on AI Fluent, of the learner's edition). */
  if (b.module != null && !moduleAllowed(course, edition, b.module)) return bad();
  /* a key card is kept once: saving it again returns the note already there */
  if (b.source === "card" && b.title) {
    const same = await prisma.fluentNote.findFirst({ where: { userId, enrolmentId, source: "card", module: b.module ?? null, title: b.title }, select: COLUMNS });
    if (same) return Response.json({ ok: true, note: toNoteRow(same), existing: true });
  }
  const count = await prisma.fluentNote.count({ where: { userId } });
  if (count >= MAX_NOTES) return Response.json({ error: NOTES_FULL }, { status: 409 });
  const row = await prisma.fluentNote.create({
    data: { userId, enrolmentId, module: b.module ?? null, title: b.title || null, body: b.body, source: b.source ?? "typed" },
    select: COLUMNS,
  });
  return Response.json({ ok: true, note: toNoteRow(row) });
}

export async function PATCH(req: NextRequest) {
  const userId = await learner();
  if (!userId) return signIn();
  const parsed = UpdateNote.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad();
  const { id, body, title } = parsed.data;
  /* The course is the note's own, whatever the address says. */
  const mine = await prisma.fluentNote.findFirst({ where: { id, userId }, select: { enrolment: { select: { product: { select: { slug: true } } } } } });
  if (!mine) return notFound();
  if (!(await holdsCourse(userId, mine.enrolment.product.slug))) return notHeld();
  const done = await prisma.fluentNote.updateMany({ where: { id, userId }, data: { body, ...(title !== undefined ? { title: title || null } : {}) } });
  if (!done.count) return notFound();
  const row = await prisma.fluentNote.findFirst({ where: { id, userId }, select: COLUMNS });
  if (!row) return notFound();
  return Response.json({ ok: true, note: toNoteRow(row) });
}

export async function DELETE(req: NextRequest) {
  const userId = await learner();
  if (!userId) return signIn();
  const parsed = RemoveNote.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return bad();
  const done = await prisma.fluentNote.deleteMany({ where: { id: parsed.data.id, userId } });
  if (!done.count) return notFound();
  return Response.json({ ok: true });
}
