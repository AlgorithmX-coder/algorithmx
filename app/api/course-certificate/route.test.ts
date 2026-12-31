import { beforeEach, describe, expect, it, vi } from "vitest";
import { PRO_TOPIC_IDS } from "@/app/pro/learn/proCourse";
import { DESK_REQUIRED_IDS } from "@/app/desk-ready/deskCourse";

/* The Cyber Pro certificate of completion: earned, never minted. Nothing
 * about the holder comes from the request; the database is stubbed and
 * these check who gets a PDF, whose name is on it, and that "not yours"
 * and "not earned" are the same 404. */

type Row = { userId: string; course: string; serial: string; completedAt: Date; issuedAt: Date; childProfileId?: string | null };
type Unit = { userId: string; course: string; learner: string; unit: number; completedAt: Date };

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  users: {} as Record<string, { id: string; name: string | null; email: string; role: string }>,
  children: {} as Record<string, { userId: string; name: string; classId: string | null; class: { orgId: string; teacherId: string } | null; createdAt?: Date }>,
  progress: {} as Record<string, { topicId: string; completedAt: Date }[]>,
  /* CourseUnitCompletion rows (Explorers, Ops) */
  units: [] as Unit[],
  /* completed Progress rows by child profile and product slug */
  weeks: [] as { childProfileId: string; slug: string; week: number; completedAt: Date | null }[],
  /* DeskProgress rows by user */
  desk: {} as Record<string, { itemId: string; completedAt: Date }[]>,
  certs: [] as Row[],
  staff: new Set<string>(),
  /* accounts that do not hold a course, "user:product" */
  without: new Set<string>(),
}));

/* Who holds a course is courseHolder.test.ts; here everyone does unless a test says not. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async (userId: string, slug: string) => !m.without.has(`${userId}:${slug}`)) }));
vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn(async () => ({ id: "e" })) }));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: vi.fn() }));
vi.mock("@/app/lib/schoolClasses", () => ({
  maySeeClass: vi.fn(async (userId: string, klass: { orgId: string }) => m.staff.has(`${userId}@${klass.orgId}`)),
}));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    user: { findUnique: vi.fn(async ({ where }: { where: { id: string } }) => m.users[where.id] ?? null) },
    childProfile: {
      findUnique: vi.fn(async ({ where }: { where: { id: string } }) => m.children[where.id] ?? null),
      /* a pupil's class profile (classId asked for), or the account's
         newest profile (resolveActiveChildProfileId) */
      findFirst: vi.fn(async ({ where }: { where: { userId: string; classId?: unknown } }) => {
        const mine = Object.entries(m.children)
          .filter(([, c]) => c.userId === where.userId && (where.classId === undefined || c.classId))
          .sort(([, a], [, b]) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
        return mine.length ? { id: mine[0][0], ...mine[0][1] } : null;
      }),
    },
    courseUnitCompletion: {
      findMany: vi.fn(async ({ where }: { where: { userId: string; course: string; learner: string } }) =>
        m.units.filter((u) => u.userId === where.userId && u.course === where.course && u.learner === where.learner),
      ),
    },
    progress: {
      findMany: vi.fn(async ({ where }: { where: { childProfileId: string; product: { slug: string } } }) =>
        m.weeks.filter((w) => w.childProfileId === where.childProfileId && w.slug === where.product.slug && w.completedAt),
      ),
    },
    deskProgress: {
      findMany: vi.fn(async ({ where }: { where: { userId: string } }) => m.desk[where.userId] ?? []),
    },
    proProgress: {
      findMany: vi.fn(async ({ where }: { where: { userId: string; topicId: { in: string[] } } }) =>
        (m.progress[where.userId] ?? []).filter((r) => where.topicId.in.includes(r.topicId)),
      ),
    },
    courseCertificate: {
      findUnique: vi.fn(async ({ where }: { where: { userId_course: { userId: string; course: string } } }) =>
        m.certs.find((c) => c.userId === where.userId_course.userId && c.course === where.userId_course.course) ?? null,
      ),
      create: vi.fn(async ({ data }: { data: Omit<Row, "issuedAt"> }) => {
        const row = { ...data, issuedAt: new Date("2026-12-08T10:00:00Z") };
        m.certs.push(row);
        return row;
      }),
    },
  },
}));

import { GET } from "./route";
import { pdfText as readPdf } from "@/app/lib/pdfText";

const get = (qs: string) => GET(new Request(`http://x/api/course-certificate?${qs}`) as never);
const finished = new Date("2026-12-01T15:30:00Z");
const allDone = () => PRO_TOPIC_IDS.map((topicId, i) => ({ topicId, completedAt: i === 40 ? finished : new Date("2026-11-20T10:00:00Z") }));

/* The words on the PDF (embedded faces, decoded: app/lib/pdfText.ts). */
const pdfText = async (res: Response) => readPdf(await res.arrayBuffer());

describe("/api/course-certificate", { timeout: 120_000 }, () => {
  beforeEach(() => {
    m.session = { user: { id: "adult" } };
    m.users = {
      adult: { id: "adult", name: "Priya Shah", email: "priya@example.com", role: "learner" },
      other: { id: "other", name: "Somebody Else", email: "else@example.com", role: "learner" },
      pupil: { id: "pupil", name: "Sam", email: "pupil.x@pupils.algorithmx.invalid", role: "pupil" },
      teacher: { id: "teacher", name: "Ms Teacher", email: "t@example.com", role: "learner" },
    };
    m.children = { kid1: { userId: "pupil", name: "Sam", classId: "c1", class: { orgId: "school1", teacherId: "teacher" } } };
    m.progress = {};
    m.units = [];
    m.weeks = [];
    m.desk = {};
    m.certs = [];
    m.staff = new Set(["teacher@school1"]);
    m.without = new Set();
  });

  it("the first certificate is made only for someone who holds the course", async () => {
    m.progress.adult = allDone();
    m.without = new Set(["adult:cyberstart-pro"]);
    expect((await get("course=pro")).status).toBe(404);
    expect(m.certs).toHaveLength(0);
    m.without = new Set();
    expect((await get("course=pro")).status).toBe(200);
    expect(m.certs).toHaveLength(1);
  });

  it("a certificate already issued always opens, with the same serial", async () => {
    m.certs = [{ userId: "adult", course: "pro", serial: "AXP-ABCD-1234", completedAt: finished, issuedAt: finished }];
    m.without = new Set(["adult:cyberstart-pro"]);
    const res = await get("course=pro");
    expect(res.status).toBe(200);
    expect(await pdfText(res)).toContain("AXP-ABCD-1234");
  });

  it("a teacher prints for a pupil who holds the course: it is the pupil's, not the teacher's, that counts", async () => {
    m.session = { user: { id: "teacher" } };
    m.progress.pupil = allDone();
    m.without = new Set(["teacher:cyberstart-pro"]);
    expect((await get("course=pro&childProfileId=kid1")).status).toBe(200);
  });

  it("signed out: 401", async () => {
    m.session = null;
    expect((await get("course=pro")).status).toBe(401);
  });

  it("an unknown course: 404", async () => {
    expect((await get("course=cyber-heroes")).status).toBe(404);
  });

  it("not earned: 404 and no certificate made", async () => {
    m.progress.adult = allDone().slice(0, -1);
    const res = await get("course=pro");
    expect(res.status).toBe(404);
    expect(m.certs).toHaveLength(0);
  });

  it("earned: a PDF with the database's name, serial and finishing day", async () => {
    m.progress.adult = allDone();
    const res = await get("course=pro&name=Mallory&date=2001-01-01");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    const text = await pdfText(res);
    expect(text).toContain("Priya Shah");
    expect(text).not.toContain("Mallory");
    expect(text).toContain("1 December 2026");
    expect(m.certs).toHaveLength(1);
    expect(m.certs[0].serial).toMatch(/^AXP-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    expect(text).toContain(m.certs[0].serial);
  });

  /* 20 s, not the 5 s default: this draws the certificate PDF more than once, which runs past 5 s when the
     whole suite loads a slow machine at once. Only this test is given more. */
  it("the same serial on every download", async () => {
    m.progress.adult = allDone();
    await get("course=pro");
    const first = m.certs[0].serial;
    await get("course=pro");
    expect(m.certs).toHaveLength(1);
    expect(await pdfText(await get("course=pro"))).toContain(first);
  }, 20_000);

  it("not yours: another learner's pupil profile is the same 404 as not earned", async () => {
    m.progress.pupil = allDone();
    m.session = { user: { id: "other" } };
    const res = await get("course=pro&childProfileId=kid1");
    expect(res.status).toBe(404);
    const missing = await get("course=pro&childProfileId=nobody");
    expect(missing.status).toBe(404);
    expect(await res.text()).toBe(await missing.text());
  });

  it("a teacher at the pupil's school prints it, with the pupil's name", async () => {
    m.progress.pupil = allDone();
    m.session = { user: { id: "teacher" } };
    const res = await get("course=pro&childProfileId=kid1");
    expect(res.status).toBe(200);
    expect(await pdfText(res)).toContain("Sam");
  });

  it("a teacher asking for a pupil who has not finished: 404", async () => {
    m.progress.pupil = allDone().slice(3);
    m.session = { user: { id: "teacher" } };
    expect((await get("course=pro&childProfileId=kid1")).status).toBe(404);
  });

  it("prints the course's CPD reference now the switch is on (owner, 2026-12-16)", async () => {
    m.progress.adult = allDone();
    const text = await pdfText(await get("course=pro"));
    expect(text).toContain("CPD26-803");
    expect(text).not.toContain("CPD26-126");
  });
});

/* Cyber Explorers, Cyber Ops and Desk Ready: the same route, with
 * completion read from the server's records of each finished unit. What a
 * browser believes (its own saved progress) never reaches these tables
 * except as the units it reports one by one, so a course the server does
 * not hold whole is refused however finished the browser thinks it is. */

const unitsFor = (userId: string, course: string, learner: string, n = 20) =>
  Array.from({ length: n }, (_, i) => ({ userId, course, learner, unit: i + 1, completedAt: i === 13 ? finished : new Date("2026-11-20T10:00:00Z") }));

describe("/api/course-certificate for Explorers and Ops", { timeout: 120_000 }, () => {
  beforeEach(() => {
    m.session = { user: { id: "adult" } };
    m.users = {
      adult: { id: "adult", name: "Priya Shah", email: "priya@example.com", role: "learner" },
      family: { id: "family", name: "Dana Okafor", email: "dana@example.com", role: "learner" },
      pupil: { id: "pupil", name: "Sam", email: "pupil.x@pupils.algorithmx.invalid", role: "pupil" },
      teacher: { id: "teacher", name: "Ms Teacher", email: "t@example.com", role: "learner" },
    };
    m.children = {
      kid1: { userId: "pupil", name: "Sam", classId: "c1", class: { orgId: "school1", teacherId: "teacher" }, createdAt: new Date("2026-09-01") },
      older: { userId: "family", name: "Ada Okafor", classId: null, class: null, createdAt: new Date("2026-09-01") },
      younger: { userId: "family", name: "Ben Okafor", classId: null, class: null, createdAt: new Date("2026-10-01") },
    };
    m.progress = {};
    m.units = [];
    m.weeks = [];
    m.desk = {};
    m.certs = [];
    m.staff = new Set(["teacher@school1"]);
  });

  for (const [course, prefix] of [["explorers", "AXE"], ["ops", "AXO"]] as const) {
    it(`${course}: nineteen of twenty on the server is refused, whatever the browser says`, async () => {
      m.units = unitsFor("adult", course, "", 19);
      const res = await get(`course=${course}&completed=true&units=20`);
      expect(res.status).toBe(404);
      expect(m.certs).toHaveLength(0);
    });

    it(`${course}: all twenty on the server gives a PDF, first name only`, async () => {
      m.units = unitsFor("adult", course, "");
      const res = await get(`course=${course}`);
      expect(res.status).toBe(200);
      const text = await pdfText(res);
      expect(text).toContain("Priya");
      expect(text).not.toContain("Shah");
      expect(text).toContain("1 December 2026");
      expect(m.certs[0].serial).toMatch(new RegExp(`^${prefix}-[A-Z0-9]{4}-[A-Z0-9]{4}$`));
    });

    it(`${course}: a child's units count for that child only`, async () => {
      m.session = { user: { id: "family" } };
      /* the older child finished; the active learner is the younger */
      m.units = unitsFor("family", course, "older");
      expect((await get(`course=${course}`)).status).toBe(404);
      m.units = unitsFor("family", course, "younger");
      const res = await get(`course=${course}`);
      expect(res.status).toBe(200);
      const text = await pdfText(res);
      expect(text).toContain("Ben");
      expect(text).not.toContain("Okafor");
      expect(m.certs[0].childProfileId).toBe("younger");
    });

    it(`${course}: ten here and ten from another learner do not add up`, async () => {
      m.units = [...unitsFor("adult", course, "", 10), ...unitsFor("adult", course, "someone").slice(10)];
      expect((await get(`course=${course}`)).status).toBe(404);
    });
  }

  it("a pupil's finished weeks from before count, and the teacher can print it", async () => {
    m.weeks = Array.from({ length: 20 }, (_, i) => ({ childProfileId: "kid1", slug: "cyberexplorers", week: i + 1, completedAt: new Date("2026-11-20T10:00:00Z") }));
    m.session = { user: { id: "teacher" } };
    const res = await get("course=explorers&childProfileId=kid1");
    expect(res.status).toBe(200);
    expect(await pdfText(res)).toContain("Sam");
  });

  it("weeks started but not finished do not count", async () => {
    m.weeks = Array.from({ length: 20 }, (_, i) => ({ childProfileId: "kid1", slug: "cyberexplorers", week: i + 1, completedAt: i === 5 ? null : new Date("2026-11-20T10:00:00Z") }));
    m.session = { user: { id: "pupil" } };
    expect((await get("course=explorers")).status).toBe(404);
  });

  it("Ops units do not count towards Explorers", async () => {
    m.units = unitsFor("adult", "ops", "");
    expect((await get("course=explorers")).status).toBe(404);
  });
});

describe("/api/course-certificate for Desk Ready", { timeout: 120_000 }, () => {
  const all = () => DESK_REQUIRED_IDS.map((itemId, i) => ({ itemId, completedAt: i === 14 ? finished : new Date("2026-11-20T10:00:00Z") }));

  beforeEach(() => {
    m.session = { user: { id: "adult" } };
    m.users = { adult: { id: "adult", name: "Priya Shah", email: "priya@example.com", role: "learner" } };
    m.children = {};
    m.units = [];
    m.weeks = [];
    m.certs = [];
  });

  it("every module and the final task: a PDF with the full name", async () => {
    m.desk.adult = [...all(), { itemId: "m3t1", completedAt: new Date("2026-11-01") }];
    const res = await get("course=desk-ready");
    expect(res.status).toBe(200);
    const text = await pdfText(res);
    expect(text).toContain("Priya Shah");
    expect(text).toContain("1 December 2026");
    expect(m.certs[0].serial).toMatch(/^AXD-[A-Z0-9]{4}-[A-Z0-9]{4}$/);
  });

  it("the final task not passed: refused", async () => {
    m.desk.adult = all().filter((r) => r.itemId !== "finalj1");
    expect((await get("course=desk-ready")).status).toBe(404);
  });

  it("a module missing: refused", async () => {
    m.desk.adult = all().filter((r) => r.itemId !== "m7done");
    expect((await get("course=desk-ready")).status).toBe(404);
    expect(m.certs).toHaveLength(0);
  });

  it("lessons alone are not a finished module", async () => {
    m.desk.adult = [...all().filter((r) => r.itemId !== "m2done"), { itemId: "m2t1", completedAt: finished }, { itemId: "m2t2", completedAt: finished }];
    expect((await get("course=desk-ready")).status).toBe(404);
  });

  it("once issued it stays, even after starting the course again", async () => {
    m.desk.adult = all();
    const first = await get("course=desk-ready");
    expect(first.status).toBe(200);
    m.desk.adult = [{ itemId: "reset:2026-12-02T09:00:00.000Z", completedAt: new Date("2026-12-02") }];
    const again = await get("course=desk-ready");
    expect(again.status).toBe(200);
    expect(m.certs).toHaveLength(1);
  });
});
