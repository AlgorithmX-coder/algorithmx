import { beforeEach, describe, expect, it, vi } from "vitest";

/* holdsCourse: the course pages' own question, asked by the saves. Runs the
 * real hasEntitlement over a stubbed database, so each kind of holder is
 * checked end to end. */

const db = vi.hoisted(() => ({
  entitlement: { findFirst: vi.fn() },
  enrolment: { findFirst: vi.fn() },
  childProfile: { count: vi.fn() },
  seat: { count: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));

import { holdsCourse, RESUME_COURSE_PRODUCT } from "./courseHolder";
import { CONSUMER_CATALOGUE } from "./consumerCatalogue";
import { RESUME_COURSES } from "./resumePoint";

const holds = (source: "PURCHASE" | "MANUAL" | "BUNDLE" | null) => db.entitlement.findFirst.mockResolvedValue(source ? { id: "ent", source } : null);

beforeEach(() => {
  vi.clearAllMocks();
  holds(null);
  db.enrolment.findFirst.mockResolvedValue(null);
  db.childProfile.count.mockResolvedValue(0);
  db.seat.count.mockResolvedValue(0);
});

describe("holdsCourse", () => {
  for (const c of CONSUMER_CATALOGUE.filter((x) => !x.workplace)) {
    it(`${c.name}: a buyer, a staff or tester grant and a school place hold it; anyone else does not`, async () => {
      expect(await holdsCourse("u1", c.slug)).toBe(false);
      for (const source of ["PURCHASE", "MANUAL", "BUNDLE"] as const) {
        holds(source);
        expect(await holdsCourse("u1", c.slug), source).toBe(true);
      }
      expect(db.entitlement.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: "u1", product: { slug: c.slug } } }));
      expect(db.enrolment.findFirst).not.toHaveBeenCalled();
    });
  }

  for (const c of CONSUMER_CATALOGUE.filter((x) => x.workplace)) {
    it(`${c.name}: a company seat, a buyer and a grant hold it with their enrolment, as the module page asks`, async () => {
      for (const source of ["PURCHASE", "MANUAL", "BUNDLE"] as const) {
        holds(source);
        db.enrolment.findFirst.mockResolvedValue({ id: "e1" });
        expect(await holdsCourse("u1", c.slug), source).toBe(true);
        db.enrolment.findFirst.mockResolvedValue(null);
        expect(await holdsCourse("u1", c.slug), `${source}, no enrolment`).toBe(false);
      }
      holds(null);
      db.enrolment.findFirst.mockResolvedValue({ id: "e1" });
      expect(await holdsCourse("u1", c.slug)).toBe(false);
    });
  }

  it("a school place or company seat ends with the organisation's access; a purchase does not", async () => {
    db.childProfile.count.mockResolvedValue(1);
    holds("BUNDLE");
    expect(await holdsCourse("pupil", "cyber-heroes")).toBe(false);
    holds("PURCHASE");
    expect(await holdsCourse("pupil", "cyber-heroes")).toBe(true);
  });

  it("nobody signed in holds nothing", async () => {
    holds("PURCHASE");
    expect(await holdsCourse("", "cyber-heroes")).toBe(false);
  });

  it("a database that cannot answer is an error, not a no, so the save is tried again", async () => {
    db.entitlement.findFirst.mockRejectedValue(new Error("db down"));
    await expect(holdsCourse("u1", "cyber-heroes")).rejects.toThrow("db down");
  });

  it("every saved place belongs to a course on the list", () => {
    const slugs = new Set(CONSUMER_CATALOGUE.map((c) => c.slug));
    for (const course of RESUME_COURSES) expect(slugs.has(RESUME_COURSE_PRODUCT[course]), course).toBe(true);
  });
});
