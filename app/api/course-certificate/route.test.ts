import { beforeEach, describe, expect, it, vi } from "vitest";
import { PRO_TOPIC_IDS } from "@/app/pro/learn/proCourse";

/* The Cyber Pro certificate of completion: earned, never minted. Nothing
 * about the holder comes from the request; the database is stubbed and
 * these check who gets a PDF, whose name is on it, and that "not yours"
 * and "not earned" are the same 404. */

type Row = { userId: string; course: string; serial: string; completedAt: Date; issuedAt: Date };

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  users: {} as Record<string, { id: string; name: string | null; email: string; role: string }>,
  children: {} as Record<string, { userId: string; name: string; classId: string | null; class: { orgId: string; teacherId: string } | null }>,
  progress: {} as Record<string, { topicId: string; completedAt: Date }[]>,
  certs: [] as Row[],
  staff: new Set<string>(),
}));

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
      findFirst: vi.fn(async ({ where }: { where: { userId: string } }) => Object.values(m.children).find((c) => c.userId === where.userId && c.classId) ?? null),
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

const get = (qs: string) => GET(new Request(`http://x/api/course-certificate?${qs}`) as never);
const finished = new Date("2026-12-01T15:30:00Z");
const allDone = () => PRO_TOPIC_IDS.map((topicId, i) => ({ topicId, completedAt: i === 40 ? finished : new Date("2026-11-20T10:00:00Z") }));

/* The PDF's text, as jsPDF writes it (uncompressed). */
const pdfText = async (res: Response) => Buffer.from(await res.arrayBuffer()).toString("latin1");

describe("/api/course-certificate", () => {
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
    m.certs = [];
    m.staff = new Set(["teacher@school1"]);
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

  it("the same serial on every download", async () => {
    m.progress.adult = allDone();
    await get("course=pro");
    const first = m.certs[0].serial;
    await get("course=pro");
    expect(m.certs).toHaveLength(1);
    expect(await pdfText(await get("course=pro"))).toContain(first);
  });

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

  it("prints no accreditation while the switch is off", async () => {
    m.progress.adult = allDone();
    const text = await pdfText(await get("course=pro"));
    expect(text).not.toMatch(/accredit|CPD|YLEA/i);
  });
});
