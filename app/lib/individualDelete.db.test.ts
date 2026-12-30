import { afterAll, beforeAll, describe, expect, it } from "vitest";

/* deleteIndividual against a REAL, PRIVATE Postgres: seed a free
 * individual with a row in every table that can hold them, delete, and
 * count what is left. Also a bystander, to show nobody
 * else is touched, and a paying customer, whose payment record must stay.
 *
 * Skipped unless DELETE_TEST_DATABASE_URL is set, and refuses to run unless
 * that database is on this machine and is not the shared algorithmx_dev.
 * Never point it at a shared or production database. To run it:
 *   createdb delete_private on a local server, then
 *   DATABASE_URL=<url> npx prisma migrate deploy
 *   DELETE_TEST_DATABASE_URL=<url> npx vitest run app/lib/individualDelete.db.test.ts */

const URL_ = process.env.DELETE_TEST_DATABASE_URL;

function safe(url: string | undefined): boolean {
  if (!url) return false;
  const u = new URL(url);
  const db = u.pathname.replace(/^\//, "");
  if (!["localhost", "127.0.0.1", "::1", "[::1]"].includes(u.hostname)) throw new Error("DELETE_TEST_DATABASE_URL must be a local database.");
  if (!db || db === "algorithmx_dev" || db === "algorithmx") throw new Error("DELETE_TEST_DATABASE_URL must be a private throwaway database, not the shared one.");
  return true;
}

const RUN = safe(URL_);
if (RUN) process.env.DATABASE_URL = URL_;

describe.skipIf(!RUN)("deleteIndividual on a private database", async () => {
  const { prisma } = await import("@/app/lib/prisma");
  const { deleteIndividual } = await import("@/app/lib/individualDelete");
  const { INDIVIDUAL_LEARNERS_ORG_SLUG } = await import("@/app/lib/cyberSecured");

  const run = Math.random().toString(36).slice(2, 8);
  const email = `sam-${run}@home.example`;
  const bystanderEmail = `ben-${run}@home.example`;
  const buyerEmail = `cara-${run}@home.example`;
  const staffId = `staff-${run}`;
  let userId = "";
  let bystanderId = "";
  let buyerId = "";
  let childIds: string[] = [];
  let enrolmentIds: string[] = [];

  async function product(slug: string, name: string) {
    return prisma.product.upsert({
      where: { slug },
      update: {},
      create: { slug, name, ageMin: 7, ageMax: 99, priceGBP: 0, weeks: 5, emoji: "x", ageRange: "7+", duration: "1h", weeksCount: 0, status: "ACTIVE" },
    });
  }

  beforeAll(async () => {
    const heroes = await product("cyberheroes", "Cyber Heroes");
    const ops = await product("cyberstart", "Cyber Ops");
    const fluent = await product("ai-fluent", "AI Fluent");
    const desk = await product("desk-ready", "Desk Ready");
    const pro = await product("cyberstart-pro", "Cyber Pro");
    const week = await prisma.courseContent.create({ data: { productId: heroes.id, week: 1, title: "W1", description: "d", order: 1 } });
    const house = await prisma.organisation.upsert({
      where: { slug: INDIVIDUAL_LEARNERS_ORG_SLUG },
      update: {},
      create: { name: "your workplace", slug: INDIVIDUAL_LEARNERS_ORG_SLUG },
    });

    const user = await prisma.user.create({ data: { email, name: "Sam" } });
    userId = user.id;
    bystanderId = (await prisma.user.create({ data: { email: bystanderEmail, name: "Ben" } })).id;
    buyerId = (await prisma.user.create({ data: { email: buyerEmail, name: "Cara" } })).id;

    /* Free access to four courses, all MANUAL. */
    for (const p of [heroes, ops, fluent, desk]) await prisma.entitlement.create({ data: { userId, productId: p.id, source: "MANUAL" } });
    await prisma.entitlement.create({ data: { userId: bystanderId, productId: heroes.id, source: "MANUAL" } });

    /* Two family children with Heroes and Ops progress. */
    const kids = await Promise.all(["Ada", "Tom"].map((name) => prisma.childProfile.create({ data: { userId, name, favouriteColour: "blue", dateOfBirth: new Date("2016-01-01") } })));
    childIds = kids.map((k) => k.id);
    await prisma.progress.create({ data: { childProfileId: childIds[0], productId: heroes.id, courseContentId: week.id, week: 1, screen: 3, stars: 2 } });
    await prisma.opsFinding.create({ data: { childProfileId: childIds[1], week: 1, callsign: "Hawk", title: "t", severity: "LOW", cvss: "3.1", location: "l", impact: "i", fix: "f", flag: "x" } });
    await prisma.opsResume.create({ data: { childProfileId: childIds[1], week: 1, beat: "b" } });
    await prisma.problemReport.create({ data: { userId, childProfileId: childIds[0], course: "heroes", place: "Week 1", path: "/lesson/1", kind: "STUCK" } });

    /* AI Fluent under the house record, with every child row. */
    const enrolment = await prisma.enrolment.create({ data: { userId, productId: fluent.id, orgId: house.id } });
    enrolmentIds = [enrolment.id];
    await prisma.moduleProgress.create({ data: { enrolmentId: enrolment.id, module: 1, completedAt: new Date() } });
    await prisma.sandboxAttempt.create({ data: { enrolmentId: enrolment.id, module: 2, tool: "COPILOT", verdict: "OK" } });
    await prisma.playbookEntry.create({ data: { enrolmentId: enrolment.id, module: 1, workflow: "w", tool: "CLAUDE", prompt: "p" } });
    await prisma.fluentNote.create({ data: { userId, enrolmentId: enrolment.id, module: 4, title: "A note", body: "b", source: "typed" } });
    await prisma.certificate.create({ data: { enrolmentId: enrolment.id, orgId: house.id, serial: `AXF-${run}`, score: 90, expiresAt: new Date(Date.now() + 864e8) } });
    await prisma.modelCall.create({ data: { userId, course: "AI_FLUENT", route: "grade" } });
    await prisma.modelCall.create({ data: { userId: bystanderId, course: "AI_FLUENT", route: "grade" } });

    /* The per-user course tables. */
    await prisma.proProgress.create({ data: { userId, moduleId: "m1", topicId: "t1" } });
    await prisma.proSavedTopic.create({ data: { userId, topicId: "t1" } });
    await prisma.deskProgress.create({ data: { userId, moduleId: "m1", itemId: "i1" } });
    await prisma.deskOffice.create({ data: { userId, jobId: "j1", state: {} } });
    await prisma.resumePoint.create({ data: { userId, course: "desk-ready", unit: "1", state: {} } });
    await prisma.learningDay.create({ data: { userId, course: "desk-ready", day: new Date("2026-12-26") } });
    await prisma.courseUnitCompletion.create({ data: { userId, course: "desk-ready", unit: 1 } });
    await prisma.courseCertificate.create({ data: { userId, course: "desk-ready", serial: `AXD-${run}`, completedAt: new Date() } });

    /* Sign-in and by-address rows. */
    await prisma.session.create({ data: { userId, sessionToken: `st-${run}`, expires: new Date(Date.now() + 864e5) } });
    await prisma.account.create({ data: { userId, type: "oauth", provider: "google", providerAccountId: `g-${run}` } });
    await prisma.passwordResetToken.create({ data: { userId, tokenHash: `h-${run}`, expiresAt: new Date(Date.now() + 36e5) } });
    await prisma.userPreference.create({ data: { userId } });
    await prisma.verificationToken.create({ data: { identifier: email, token: `vt-${run}`, expires: new Date(Date.now() + 36e5) } });
    await prisma.pendingSignup.create({ data: { id: `ps-${run}`, email, name: "Sam", hashedPassword: "x", codeHash: "y", expiresAt: new Date(Date.now() + 36e5) } });
    await prisma.waitlistEntry.create({ data: { email, productId: pro.id } });

    /* A customer who paid, with the record of the payment. */
    await prisma.entitlement.create({ data: { userId: buyerId, productId: pro.id, source: "PURCHASE" } });
    await prisma.consumerPurchase.create({ data: { userId: buyerId, slug: pro.slug, amountPence: 9900, stripeSessionId: `cs-${run}`, paymentIntentId: `pi-${run}`, buyerEmail } });
  });

  afterAll(async () => {
    await prisma.consumerPurchase.deleteMany({ where: { stripeSessionId: `cs-${run}` } });
    await prisma.modelCall.deleteMany({ where: { userId: { in: [bystanderId, buyerId] } } });
    await prisma.user.deleteMany({ where: { email: { in: [email, bystanderEmail, buyerEmail] } } });
    await prisma.courseContent.deleteMany({ where: { title: "W1", description: "d" } });
    await prisma.$disconnect();
  });

  it("asks for confirmation for the customer who paid, and leaves their account exactly as it was", async () => {
    const r = await deleteIndividual(buyerId, staffId);
    expect(r).toEqual({ ok: false, status: 409, message: "This person has paid. Confirm you want to delete a paying customer." });
    expect(await prisma.user.count({ where: { id: buyerId } })).toBe(1);
    expect(await prisma.entitlement.count({ where: { userId: buyerId } })).toBe(1);
    expect(await prisma.consumerPurchase.count({ where: { userId: buyerId } })).toBe(1);
  });

  it("deletes the customer who paid once confirmed, and keeps the payment record", async () => {
    const r = await deleteIndividual(buyerId, staffId, { confirmPaid: true });
    expect(r).toMatchObject({ ok: true, paid: true, courses: ["Cyber Pro"], consumerPurchaseKept: 1 });
    expect(await prisma.user.count({ where: { id: buyerId } })).toBe(0);
    expect(await prisma.entitlement.count({ where: { userId: buyerId } })).toBe(0);
    expect(await prisma.consumerPurchase.findUnique({ where: { stripeSessionId: `cs-${run}` } })).toMatchObject({
      userId: null,
      slug: "cyberstart-pro",
      amountPence: 9900,
      paymentIntentId: `pi-${run}`,
      buyerEmail,
    });
  });

  it("deletes the free individual: no row anywhere still points at them", async () => {
    const r = await deleteIndividual(userId, staffId);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.email).toBe(email);
    expect(r.courses.sort()).toEqual(["AI Fluent", "Cyber Heroes", "Cyber Ops", "Desk Ready"]);

    const children = { in: childIds };
    const enrolments = { in: enrolmentIds };
    const left = {
      user: await prisma.user.count({ where: { id: userId } }),
      userByEmail: await prisma.user.count({ where: { email } }),
      entitlement: await prisma.entitlement.count({ where: { userId } }),
      childProfile: await prisma.childProfile.count({ where: { OR: [{ userId }, { id: children }] } }),
      progress: await prisma.progress.count({ where: { childProfileId: children } }),
      opsFinding: await prisma.opsFinding.count({ where: { childProfileId: children } }),
      opsResume: await prisma.opsResume.count({ where: { childProfileId: children } }),
      problemReport: await prisma.problemReport.count({ where: { OR: [{ userId }, { childProfileId: children }, { path: "/lesson/1", place: "Week 1", userId: null }] } }),
      enrolment: await prisma.enrolment.count({ where: { OR: [{ userId }, { id: enrolments }] } }),
      moduleProgress: await prisma.moduleProgress.count({ where: { enrolmentId: enrolments } }),
      sandboxAttempt: await prisma.sandboxAttempt.count({ where: { enrolmentId: enrolments } }),
      playbookEntry: await prisma.playbookEntry.count({ where: { enrolmentId: enrolments } }),
      fluentNote: await prisma.fluentNote.count({ where: { userId } }),
      certificate: await prisma.certificate.count({ where: { enrolmentId: enrolments } }),
      modelCall: await prisma.modelCall.count({ where: { userId } }),
      proProgress: await prisma.proProgress.count({ where: { userId } }),
      proSavedTopic: await prisma.proSavedTopic.count({ where: { userId } }),
      deskProgress: await prisma.deskProgress.count({ where: { userId } }),
      deskOffice: await prisma.deskOffice.count({ where: { userId } }),
      resumePoint: await prisma.resumePoint.count({ where: { userId } }),
      learningDay: await prisma.learningDay.count({ where: { userId } }),
      courseUnitCompletion: await prisma.courseUnitCompletion.count({ where: { userId } }),
      courseCertificate: await prisma.courseCertificate.count({ where: { userId } }),
      session: await prisma.session.count({ where: { userId } }),
      account: await prisma.account.count({ where: { userId } }),
      passwordResetToken: await prisma.passwordResetToken.count({ where: { userId } }),
      userPreference: await prisma.userPreference.count({ where: { userId } }),
      verificationToken: await prisma.verificationToken.count({ where: { identifier: email } }),
      pendingSignup: await prisma.pendingSignup.count({ where: { email } }),
      waitlistEntry: await prisma.waitlistEntry.count({ where: { email } }),
    };
    expect(left).toEqual(Object.fromEntries(Object.keys(left).map((k) => [k, 0])));
  });

  it("leaves everyone else alone", async () => {
    expect(await prisma.user.count({ where: { id: bystanderId } })).toBe(1);
    expect(await prisma.entitlement.count({ where: { userId: bystanderId } })).toBe(1);
    expect(await prisma.modelCall.count({ where: { userId: bystanderId } })).toBe(1);
    expect(await prisma.organisation.count({ where: { slug: INDIVIDUAL_LEARNERS_ORG_SLUG } })).toBe(1);
  });
});
