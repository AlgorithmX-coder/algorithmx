import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

/* The places lock against a REAL, PRIVATE Postgres: many teachers adding,
 * moving and removing at the same instant must never pass the licence.
 *
 * Skipped unless SCHOOL_TEST_DATABASE_URL is set, and refuses to run unless
 * that database is on this machine and is not the shared algorithmx_dev.
 * To run it:
 *   createdb school_private, DATABASE_URL=<url> npx prisma migrate deploy
 *   SCHOOL_TEST_DATABASE_URL=<url> npx vitest run app/lib/schoolPlaces.db.test.ts */

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }) }));

const URL_ = process.env.SCHOOL_TEST_DATABASE_URL;

function safe(url: string | undefined): boolean {
  if (!url) return false;
  const u = new URL(url);
  const db = u.pathname.replace(/^\//, "");
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(u.hostname)) throw new Error("SCHOOL_TEST_DATABASE_URL must be a local database.");
  if (!db || db === "algorithmx_dev" || db === "algorithmx") throw new Error("SCHOOL_TEST_DATABASE_URL must be a private throwaway database, not the shared one.");
  return true;
}

const RUN = safe(URL_);
if (RUN) process.env.DATABASE_URL = URL_;

describe.skipIf(!RUN)("the places lock on a private database", async () => {
  const { prisma } = await import("@/app/lib/prisma");
  const { addPupils, movePupil, removePupil } = await import("@/app/lib/schoolClasses");
  const run = Math.random().toString(36).slice(2, 8);
  const orgId = `org-${run}`;
  const scope = { orgId };
  const A = `a-${run}`;
  const B = `b-${run}`;
  const spent = () => prisma.placeRedemption.count({ where: { orgId, creditedBackAt: null } });
  const licence = (n: number) => prisma.organisation.update({ where: { id: orgId }, data: { seatsPurchased: n } });

  beforeAll(async () => {
    const [p1, p2] = await Promise.all(
      [1, 2].map((n) =>
        prisma.product.create({
          data: { slug: `p${n}-${run}`, name: `P${n}`, ageMin: 6, ageMax: 9, priceGBP: 0, weeks: 20, emoji: "x", ageRange: "6-9", duration: "x", weeksCount: 20 },
        }),
      ),
    );
    await prisma.organisation.create({ data: { id: orgId, name: run, slug: run, plan: "TEAM", seatsPurchased: 5 } });
    await prisma.user.create({ data: { id: `t-${run}`, email: `t-${run}@x.invalid` } });
    await prisma.class.createMany({
      data: [
        { id: A, orgId, teacherId: `t-${run}`, name: "A", code: `A${run}`, productId: p1.id },
        { id: B, orgId, teacherId: `t-${run}`, name: "B", code: `B${run}`, productId: p2.id },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { children: { some: { class: { orgId } } } } });
    await prisma.organisation.delete({ where: { id: orgId } });
    await prisma.user.delete({ where: { id: `t-${run}` } });
    await prisma.product.deleteMany({ where: { slug: { endsWith: run } } });
    await prisma.$disconnect();
  });

  it("twelve adds at once into five places add exactly five", async () => {
    const res = await Promise.all(
      Array.from({ length: 12 }, (_, i) => addPupils({ scope, classId: A, pupils: [{ name: `Add${i}`, familyName: null }] })),
    );
    expect(res.filter((r) => r.ok).length).toBe(5);
    expect(await spent()).toBe(5);
  });

  it("the same child pressed twice at once is added once", async () => {
    await licence(20);
    const res = await Promise.all([1, 2, 3].map(() => addPupils({ scope, classId: A, pupils: [{ name: "Twice", familyName: "Pressed" }] })));
    expect(res.filter((r) => r.ok).length).toBe(1);
  });

  it("a register that does not fit adds nobody", async () => {
    const before = await spent();
    await licence(before + 2);
    const res = await addPupils({ scope, classId: A, pupils: ["X", "Y", "Z"].map((name) => ({ name, familyName: null })) });
    expect(res).toMatchObject({ ok: false, error: "seats_full", detail: "2" });
    expect(await spent()).toBe(before);
  });

  it("moves to another course at once never pass the licence", async () => {
    const before = await spent();
    await licence(before + 2);
    const kids = await prisma.childProfile.findMany({ where: { classId: A }, take: 5, select: { id: true } });
    const res = await Promise.all(kids.map((k) => movePupil({ scope, childProfileId: k.id, toClassId: B })));
    expect(res.filter((r) => r.ok).length).toBe(2);
    expect(await spent()).toBe(before + 2);
  });

  it("removing one who never signed in gives the place back, once, however often it is pressed", async () => {
    const before = await spent();
    const kid = await prisma.childProfile.findFirstOrThrow({ where: { classId: A }, select: { id: true } });
    const res = await Promise.all([1, 2, 3].map(() => removePupil(scope, kid.id)));
    expect(res.filter((r) => r.ok).length).toBe(1);
    expect(await spent()).toBe(before - 1);
  });

  it("clearing pictures does not turn a child who has been in into one who has not", async () => {
    const before = await spent();
    const kid = await prisma.childProfile.findFirstOrThrow({ where: { classId: A }, select: { id: true, userId: true } });
    await prisma.user.update({ where: { id: kid.userId }, data: { lastSignInAt: new Date(), hashedPassword: null } });
    expect(await removePupil(scope, kid.id)).toEqual({ ok: true, placeBack: false });
    expect(await spent()).toBe(before);
  });
});
