import { auth } from "@/app/lib/auth";
import { prisma } from "@/app/lib/prisma";
import { NextResponse } from "next/server";
import { HERO_COLOURS } from "@/app/lib/heroColours";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const children = await prisma.childProfile.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(children);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  // Contract-drift guard. Previously a wizard-vs-API field rename
  // silently surfaced as "Name is required" because the caller sent
  // `childName` instead of `name` — the type check below failed
  // first and the real problem (wrong field shape) was invisible.
  // Naming the missing fields and echoing what was received makes
  // the next mismatch obvious from the network panel alone.
  const bodyShape = body as Record<string, unknown>;
  const required = ["name", "dateOfBirth", "favouriteColour"] as const;
  const missing = required.filter((k) => !(k in bodyShape));
  if (missing.length > 0) {
    return NextResponse.json(
      {
        error: `Missing required field${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}`,
        expected: required,
        received: Object.keys(bodyShape),
      },
      { status: 400 },
    );
  }

  const { name, dateOfBirth, favouriteColour } = bodyShape as {
    name?: unknown;
    dateOfBirth?: unknown;
    favouriteColour?: unknown;
  };

  if (typeof name !== "string" || name.trim().length === 0) {
    return NextResponse.json({ error: "Name is required" }, { status: 400 });
  }

  if (typeof dateOfBirth !== "string" || dateOfBirth.trim().length === 0) {
    return NextResponse.json(
      { error: "Date of birth is required" },
      { status: 400 },
    );
  }

  const dob = new Date(dateOfBirth);
  if (Number.isNaN(dob.getTime())) {
    return NextResponse.json(
      { error: "Date of birth must be a valid date" },
      { status: 400 },
    );
  }

  if (dob.getTime() >= Date.now()) {
    return NextResponse.json(
      { error: "Date of birth must be in the past" },
      { status: 400 },
    );
  }

  if (typeof favouriteColour !== "string" || favouriteColour.trim().length === 0) {
    return NextResponse.json(
      { error: "Favourite colour is required" },
      { status: 400 },
    );
  }

  /* A school pupil answers through PATCH, which updates the profile their
     teacher made. A second profile here would split them from their class. */
  if (await prisma.childProfile.count({ where: { userId: session.user.id, classId: { not: null } } })) {
    return NextResponse.json({ error: "A school pupil already has a profile" }, { status: 403 });
  }

  /* One seat is one child (owner, 2026-12-09). A family account keeps the
     child it was set up with: asking again updates nothing and hands that
     same profile back, so the wizard still lands on /welcome. */
  const existing = await prisma.childProfile.findFirst({
    where: { userId: session.user.id },
    orderBy: { createdAt: "asc" },
  });
  if (existing) return NextResponse.json(existing, { status: 200 });

  const child = await prisma.childProfile.create({
    data: {
      userId: session.user.id,
      name: name.trim(),
      dateOfBirth: dob,
      favouriteColour: favouriteColour.trim(),
    },
  });

  return NextResponse.json(child, { status: 201 });
}

/**
 * A school pupil's answers to the Cyber Heroes welcome questions (owner,
 * 2026-12-04: school pupils get the same first sign-in as a family child).
 *
 * A pupil already has a profile, made by their teacher and tied to their
 * class, so this UPDATES that one rather than making a second: a second
 * profile would carry no class and become the "newest" child, splitting the
 * pupil from their class and their progress. Only the colour is asked; the
 * name is the one the teacher typed, and a pupil is never asked their age
 * (the privacy page promises schools that). Family accounts keep POST.
 */
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => null)) as { favouriteColour?: unknown } | null;
  const slug = typeof body?.favouriteColour === "string" ? body.favouriteColour.trim() : "";
  if (!HERO_COLOURS.some((c) => c.slug === slug)) {
    return NextResponse.json({ error: "Pick a colour" }, { status: 400 });
  }

  const pupil = await prisma.childProfile.findFirst({
    where: { userId: session.user.id, classId: { not: null } },
    orderBy: { createdAt: "asc" },
    select: { id: true },
  });
  if (!pupil) {
    return NextResponse.json({ error: "Not a school pupil" }, { status: 403 });
  }

  await prisma.childProfile.update({
    where: { id: pupil.id },
    data: { favouriteColour: slug, welcomedAt: new Date() },
  });
  return NextResponse.json({ ok: true });
}
