import { beforeEach, describe, expect, it, vi } from "vitest";

/* AI Fluent's second certificate, the library's, for an edition 3 learner
 * (finished the earlier nine-module course, moved to the library) who then
 * finishes the library. Prisma is mocked. */

const m = vi.hoisted(() => ({
  made: null as null | { serial: string; completedAt: Date; issuedAt: Date; course: string; userId: string },
  creates: [] as unknown[],
  failNextCreate: false,
  holds: true,
}));
/* Who holds a course is courseHolder.test.ts; here the learner does unless a test says not. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => m.holds) }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    courseCertificate: {
      findUnique: vi.fn(async () => m.made),
      create: vi.fn(async ({ data }: { data: { userId: string; course: string; serial: string; completedAt: Date } }) => {
        m.creates.push(data);
        if (m.failNextCreate) {
          m.failNextCreate = false;
          m.made = { ...data, serial: "AXF-OTHR-0001", issuedAt: new Date("2027-01-10T09:00:00Z") };
          throw new Error("unique");
        }
        m.made = { ...data, issuedAt: new Date("2027-01-10T09:00:00Z") };
        return m.made;
      }),
    },
    certificate: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    enrolment: { update: vi.fn(), updateMany: vi.fn(), findFirst: vi.fn() },
  },
}));

import { prisma } from "@/app/lib/prisma";
import { LIBRARY_CERT_COURSE, libraryCertificateFor, libraryExpiresAt, libraryFinalScore, libraryFinishedOn, librarySheet } from "./fluentLibraryCertificate";
import { CERT_COPY, enrolmentCertificateSheet, fmtDate } from "./aiClearedCertificate";
import { CORE_MODULES, FINISH_MODULE } from "@/app/ai-fluent/library/catalogue";
import { INDIVIDUAL_LEARNERS_ORG_SLUG } from "./cyberSecured";

const d = (day: number) => new Date(Date.UTC(2027, 0, day, 10));
const nine = Array.from({ length: 9 }, (_, i) => ({ module: i + 1, completedAt: new Date("2026-11-01T10:00:00Z") }));
/* the core on days 1-5, four chosen on days 6-9, the finish on day 10 (it completes the library), one more chosen on day 12 */
const core = CORE_MODULES.map((module, i) => ({ module, completedAt: d(i + 1) }));
const chosen = [201, 202, 203, 204].map((module, i) => ({ module, completedAt: d(6 + i) }));
const finish = { module: FINISH_MODULE, completedAt: d(10), proveScore: 9, proveTotal: 10 };
const extra = { module: 205, completedAt: d(12) };
const finishedRows = [...nine, ...core, ...chosen, finish, extra];
const ORG = { name: "Example Ltd", slug: "example" };

beforeEach(() => {
  m.made = null;
  m.creates = [];
  m.failNextCreate = false;
  m.holds = true;
  vi.clearAllMocks();
});

describe("when the library was finished", () => {
  it("is the pass that first met the rule, not a later one", () => {
    expect(libraryFinishedOn(finishedRows)).toEqual(d(10));
  });

  it("is the last needed pass when the finish came early", () => {
    const early = [...core, { ...finish, completedAt: d(2) }, ...chosen];
    expect(libraryFinishedOn(early)).toEqual(d(9));
  });

  it("is null while it is not finished, and the nine never count", () => {
    expect(libraryFinishedOn([...nine, ...core, ...chosen])).toBeNull();
    expect(libraryFinishedOn([...nine, ...core, finish, chosen[0]])).toBeNull();
    expect(libraryFinishedOn(nine)).toBeNull();
    expect(libraryFinishedOn([...core, ...chosen.map((r) => ({ ...r, completedAt: null })), finish])).toBeNull();
  });
});

describe("score and expiry", () => {
  it("the score is the finish module's Prove, as a percentage", () => {
    expect(libraryFinalScore(finishedRows)).toBe(90);
    expect(libraryFinalScore(nine)).toBe(0);
  });

  it("valid for twelve months from the day it was issued", () => {
    expect(libraryExpiresAt(new Date("2027-01-10T09:00:00Z"))).toEqual(new Date("2028-01-10T09:00:00Z"));
  });
});

describe("issuing", () => {
  const three = { userId: "u1", edition: 3, modules: finishedRows };

  it("is first made only for someone who holds the course; once made it always opens", async () => {
    m.holds = false;
    expect(await libraryCertificateFor(three)).toBeNull();
    expect(m.creates).toHaveLength(0);
    m.holds = true;
    const made = await libraryCertificateFor(three);
    m.holds = false;
    expect((await libraryCertificateFor(three))?.serial).toBe(made?.serial);
  });

  it("an edition 3 learner who finished the library gets it once", async () => {
    const first = await libraryCertificateFor(three);
    expect(first).toMatchObject({ completedAt: d(10), score: 90 });
    expect(first?.serial).toMatch(/^AXF-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(m.creates).toEqual([{ userId: "u1", course: LIBRARY_CERT_COURSE, serial: first?.serial, completedAt: d(10) }]);
    const again = await libraryCertificateFor({ ...three, modules: [...finishedRows, { module: 206, completedAt: d(20) }] });
    expect(again).toEqual(first);
    expect(prisma.courseCertificate.create).toHaveBeenCalledTimes(1);
  });

  it("two first views at once share the one made first", async () => {
    m.failNextCreate = true;
    const c = await libraryCertificateFor(three);
    expect(c?.serial).toBe("AXF-OTHR-0001");
    expect(prisma.courseCertificate.create).toHaveBeenCalledTimes(1);
  });

  it("not yet: no certificate, nothing made", async () => {
    expect(await libraryCertificateFor({ ...three, modules: [...nine, ...core] })).toBeNull();
    expect(prisma.courseCertificate.create).not.toHaveBeenCalled();
  });

  it("an edition 2 learner never gets one: their one certificate is already the library's", async () => {
    expect(await libraryCertificateFor({ ...three, edition: 2 })).toBeNull();
    expect(await libraryCertificateFor({ ...three, edition: 1 })).toBeNull();
    expect(await libraryCertificateFor({ ...three, edition: null })).toBeNull();
    expect(prisma.courseCertificate.findUnique).not.toHaveBeenCalled();
    expect(prisma.courseCertificate.create).not.toHaveBeenCalled();
  });

  it("never touches the enrolment's result or the earlier certificate", async () => {
    await libraryCertificateFor(three);
    await libraryCertificateFor(three);
    for (const f of [prisma.certificate.findUnique, prisma.certificate.create, prisma.certificate.update, prisma.certificate.delete, prisma.enrolment.update, prisma.enrolment.updateMany]) {
      expect(f).not.toHaveBeenCalled();
    }
  });
});

describe("the wording", () => {
  const cert = { serial: "AXF-LIBR-0001", completedAt: d(10), issuedAt: d(11), expiresAt: libraryExpiresAt(d(11)), score: 90 };
  const sheet = librarySheet({ org: ORG, modules: finishedRows }, "Sam Example", cert);

  it("is the library's, the same sheet an edition 2 certificate gets", () => {
    const two = enrolmentCertificateSheet({ course: "ai-fluent", holder: "Sam Example", firm: "Example Ltd", track: null, completedAt: d(10), issuedAt: d(11), expiresAt: cert.expiresAt, serial: cert.serial, edition: 2, modules: finishedRows });
    expect(sheet).toEqual(two);
    expect(sheet.summary).not.toBe(CERT_COPY["ai-fluent"].summary);
    expect(sheet.summary).not.toMatch(/nine modules/);
  });

  it("dated the day the library was finished, with its own serial, and no desk", () => {
    const fact = (l: string) => sheet.facts.find((f) => f.label === l)?.value;
    expect(fact("Completed")).toBe(fmtDate(d(10)));
    expect(fact("Serial")).toBe("AXF-LIBR-0001");
    expect(fact("Track")).toBeUndefined();
    expect(sheet.of).toBe("Example Ltd");
  });

  it("lists only library modules passed by that day: not the nine, not the one passed after", () => {
    const listed = sheet.listed?.items ?? [];
    const words = JSON.stringify(sheet);
    expect(words).not.toMatch(/Summarise/);
    expect(listed.length === 0 || !listed.some((t) => /Meetings/.test(t))).toBe(true);
    expect(words).not.toMatch(/Meetings/);
  });

  it("an individual learner's names no company", () => {
    expect(librarySheet({ org: { name: "Individual learners", slug: INDIVIDUAL_LEARNERS_ORG_SLUG }, modules: finishedRows }, "Sam", cert).of).toBeNull();
  });
});
