import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* AI Cleared grew from five modules to seven. A certificate says what was
 * done by its completion date: seven topics and "2 hours" for a learner who
 * finished all seven, the five-module wording and "1.5 hours", word for
 * word, for one who finished the five, even after they take Modules 6 and 7.
 * The completion tests run the real saveScreen and completeIfFinished over
 * an in-memory database, so the dates are the ones the code writes. */

type Row = { enrolmentId: string; module: number; phase: string; screen: number; proveScore?: number; proveTotal?: number; completedAt?: Date | null };

const mem = vi.hoisted(() => ({
  rows: new Map<number, Record<string, unknown>>(),
  enrolment: { completedAt: null as Date | null, finalScore: null as number | null },
  /* Milliseconds added to every module date the database stores: a module
   * written by a server whose clock runs ahead of the one that stamps. */
  skew: 0,
}));

vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    moduleProgress: {
      findUnique: vi.fn(async ({ where }: { where: { enrolmentId_module: { module: number } } }) => mem.rows.get(where.enrolmentId_module.module) ?? null),
      upsert: vi.fn(async ({ where, update, create }: { where: { enrolmentId_module: { module: number } }; update: Row; create: Row }) => {
        const n = where.enrolmentId_module.module;
        const had = mem.rows.get(n);
        const data = (had ? update : create) as Row;
        const completedAt = data.completedAt && data.completedAt !== had?.completedAt ? new Date(data.completedAt.getTime() + mem.skew) : (data.completedAt ?? null);
        const row = { ...(had ?? {}), ...data, module: n, completedAt };
        mem.rows.set(n, row);
        return row;
      }),
      findMany: vi.fn(async () => [...mem.rows.values()]),
    },
    enrolment: {
      findUnique: vi.fn(async () => ({ completedAt: mem.enrolment.completedAt, product: { slug: "ai-cleared" } })),
      update: vi.fn(async ({ data }: { data: { completedAt: Date; finalScore: number | null } }) => {
        mem.enrolment.completedAt = data.completedAt;
        mem.enrolment.finalScore = data.finalScore;
        return {};
      }),
    },
  },
}));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn() }));
vi.mock("@/app/lib/entitlements", () => ({ grantEntitlement: vi.fn() }));

import { saveScreen } from "@/app/lib/aiCleared";
import { CERT_COPY, CLEARED_FIVE, EDITION_GRACE_MS, certCopyFor, clearedEdition, enrolmentCertificateSheet } from "@/app/lib/aiClearedCertificate";
import { MODULE_LIST } from "@/app/ai-cleared/manifests";
import { aboutLength, totalMinutes } from "@/app/ai-cleared/engine/courseLength";

/* What a five-module certificate has always said, copied from the release
 * before Modules 6 and 7. */
const FIVE_PDF_BODY = "has completed AI Cleared: the modules on what happens to what you type, the paste test, getting the answer without the data, trust but verify, and shadow AI, and passed the final assessment.";
const FIVE_SUMMARY = "The modules on what happens to what you type, the paste test, getting the answer without the data, trust but verify, and shadow AI, and the final assessment passed.";
const SEVEN_TOPICS = ["what happens to what you type", "the paste test", "getting the answer without the data", "trust but verify", "AI that acts for you", "AI in meetings and fake voices and faces", "shadow AI"];

const FIVE_IDS = [1, 2, 3, 4, 5];
const ISSUED = new Date("2026-11-21T12:00:00Z");

async function finish(n: number) {
  await saveScreen({ enrolmentId: "e1", module: n, phase: "done", screen: 0, proveScore: n === 5 ? 9 : 5, proveTotal: n === 5 ? 10 : 5, completed: true });
}

function modules() {
  return [...mem.rows.values()].map((r) => ({ module: r.module as number, completedAt: (r.completedAt as Date | null) ?? null }));
}

function sheet(args: { completedAt: Date | null; issuedAt?: Date }) {
  return enrolmentCertificateSheet({
    course: "ai-cleared",
    holder: "Rowan Testfield",
    firm: "Pellbrook",
    track: "Finance and payroll",
    completedAt: args.completedAt,
    issuedAt: args.issuedAt ?? ISSUED,
    expiresAt: new Date("2027-11-21T12:00:00Z"),
    serial: "AXC-RK5X-68KV",
    modules: modules(),
  });
}

const fact = (s: ReturnType<typeof sheet>, label: string) => s.facts.find((f) => f.label === label)?.value;

describe("AI Cleared certificate editions", () => {
  beforeEach(() => {
    mem.rows.clear();
    mem.enrolment.completedAt = null;
    mem.enrolment.finalScore = null;
    mem.skew = 0;
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());

  it("keeps the five-module wording word for word, with 1.5 hours", () => {
    expect(CLEARED_FIVE.pdfBody).toBe(FIVE_PDF_BODY);
    expect(CLEARED_FIVE.summary).toBe(FIVE_SUMMARY);
    expect(CLEARED_FIVE.length).toBe("1.5 hours");
    expect(CLEARED_FIVE.completed).toBe(CERT_COPY["ai-cleared"].completed);
  });

  it("names all seven topics and the course's own length on the seven-module wording", () => {
    const copy = CERT_COPY["ai-cleared"];
    for (const t of SEVEN_TOPICS) {
      expect(copy.pdfBody).toContain(t);
      expect(copy.summary).toContain(t);
    }
    expect(copy.length).toBe("2 hours");
    expect(aboutLength(totalMinutes(MODULE_LIST))).toBe("about two hours");
  });

  it("a learner who finishes all seven, through the real completion code, gets the seven", async () => {
    vi.setSystemTime(new Date("2026-12-17T09:00:00Z"));
    for (const m of MODULE_LIST) {
      vi.advanceTimersByTime(15 * 60 * 1000);
      await finish(m.n);
    }
    const stamp = mem.enrolment.completedAt;
    expect(stamp).toBeInstanceOf(Date);
    expect(mem.enrolment.finalScore).toBe(90);
    for (const r of modules()) expect(r.completedAt!.getTime()).toBeLessThanOrEqual(stamp!.getTime());
    expect(clearedEdition({ completedAt: stamp, issuedAt: new Date(), modules: modules() })).toBe("seven");
    const s = sheet({ completedAt: stamp });
    expect(s.summary).toBe(CERT_COPY["ai-cleared"].summary);
    expect(fact(s, "Course length")).toBe("2 hours");
  });

  it("still gets the seven when the last module's date is a few seconds after the stamp (two servers' clocks)", async () => {
    vi.setSystemTime(new Date("2026-12-17T09:00:00Z"));
    for (const m of MODULE_LIST.slice(0, -1)) {
      vi.advanceTimersByTime(15 * 60 * 1000);
      await finish(m.n);
    }
    mem.skew = 5000;
    await finish(MODULE_LIST[MODULE_LIST.length - 1].n);
    const stamp = mem.enrolment.completedAt!;
    const last = mem.rows.get(MODULE_LIST[MODULE_LIST.length - 1].n)!.completedAt as Date;
    expect(last.getTime()).toBeGreaterThan(stamp.getTime());
    expect(clearedEdition({ completedAt: stamp, issuedAt: new Date(), modules: modules() })).toBe("seven");
  });

  it("a learner who finished the five keeps the five, their date and 1.5 hours", () => {
    for (const n of FIVE_IDS) mem.rows.set(n, { module: n, completedAt: new Date("2026-11-20T10:00:00Z") });
    const done = new Date("2026-11-21T09:00:00Z");
    const s = sheet({ completedAt: done });
    expect(s.summary).toBe(FIVE_SUMMARY);
    expect(fact(s, "Course length")).toBe("1.5 hours");
    expect(fact(s, "Completed")).toBe("21 November 2026");
    expect(fact(s, "Serial")).toBe("AXC-RK5X-68KV");
  });

  it("a five-module finisher who later takes Modules 6 and 7 keeps exactly the same certificate", async () => {
    vi.setSystemTime(new Date("2026-11-20T10:00:00Z"));
    for (const n of FIVE_IDS) mem.rows.set(n, { enrolmentId: "e1", module: n, phase: "DONE", screen: 0, completedAt: new Date() });
    const done = new Date("2026-11-21T09:00:00Z");
    mem.enrolment.completedAt = done;
    const before = sheet({ completedAt: done });

    vi.setSystemTime(new Date("2026-12-17T09:00:00Z"));
    await finish(6);
    vi.advanceTimersByTime(EDITION_GRACE_MS);
    await finish(7);

    expect(mem.enrolment.completedAt).toBe(done);
    expect(modules().filter((m) => m.completedAt).length).toBe(MODULE_LIST.length);
    expect(clearedEdition({ completedAt: done, issuedAt: ISSUED, modules: modules() })).toBe("five");
    expect(sheet({ completedAt: done })).toEqual(before);
  });

  it("a certificate made before its completion date was recorded falls back to its issue date", () => {
    for (const n of FIVE_IDS) mem.rows.set(n, { module: n, completedAt: new Date("2026-10-01T10:00:00Z") });
    for (const n of [6, 7]) mem.rows.set(n, { module: n, completedAt: new Date("2026-12-17T10:00:00Z") });
    expect(clearedEdition({ completedAt: null, issuedAt: new Date("2026-10-02T09:00:00Z"), modules: modules() })).toBe("five");
  });

  it("the other courses have one wording", () => {
    for (const course of ["ai-fluent", "cyber-awareness"] as const) {
      expect(certCopyFor(course, { completedAt: null, issuedAt: ISSUED, modules: [] })).toBe(CERT_COPY[course]);
    }
  });
});
