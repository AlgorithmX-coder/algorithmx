import { beforeEach, describe, expect, it, vi } from "vitest";

/* The server half with Prisma and the mailer stubbed: the account limit,
 * when the support email goes and what it says, and staff updates. */

const h = vi.hoisted(() => {
  const rate = new Map<string, number>();
  return {
    rate,
    emailedMine: 0,
    emailedSame: 0,
    sends: [] as { to: string; subject: string; text?: string; html: string }[],
    sendFails: false,
    updates: [] as unknown[],
    updateMany: vi.fn(async (args: unknown) => ({ count: args ? 1 : 0 })),
  };
});

vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    rateLimit: {
      upsert: async (a: { where: { key_windowStart: { key: string; windowStart: Date } } }) => {
        const k = `${a.where.key_windowStart.key}@${a.where.key_windowStart.windowStart.getTime()}`;
        h.rate.set(k, (h.rate.get(k) ?? 0) + 1);
        return { count: h.rate.get(k)! };
      },
      deleteMany: async () => ({ count: 0 }),
    },
    problemReport: {
      count: async (a: { where: { userId?: string } }) => (a.where.userId ? h.emailedMine : h.emailedSame),
      update: async (a: unknown) => {
        h.updates.push(a);
        return {};
      },
      updateMany: h.updateMany,
    },
  },
}));
vi.mock("@/app/lib/resend", () => ({
  sendEmail: async (m: (typeof h.sends)[number]) => {
    if (h.sendFails) throw new Error("mail down");
    h.sends.push(m);
  },
}));
vi.mock("@/app/lib/opsAlert", () => ({ OPS_ALERT_TO: "support@example.test" }));

import { alertEmail, alertSupport, emailDecision, reportAllowed, reporterLine, updateReport, type AlertFacts } from "./problemReport.server";

const facts: AlertFacts & { userId: string } = {
  id: "rep-1",
  userId: "user-1",
  course: "pro",
  place: "Module 6, topic 2",
  path: "/pro/module6?topic=2",
  kind: "NOT_WORKING",
  note: "The <Next> button does nothing",
  who: "Jane Smith (jane@example.test)",
  userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) Version/18.2 Mobile/15E148 Safari/604.1",
  viewportW: 390,
  viewportH: 844,
  pixelRatio: 3,
  online: true,
  language: "en-GB",
  buildId: "31988f500abcdef",
};

beforeEach(() => {
  h.rate.clear();
  h.emailedMine = 0;
  h.emailedSame = 0;
  h.sends = [];
  h.sendFails = false;
  h.updates = [];
  h.updateMany.mockClear();
});

describe("reportAllowed", () => {
  it("lets an account send 5 in an hour, then stops it", async () => {
    const now = Date.UTC(2026, 11, 26, 10, 5);
    for (let i = 0; i < 5; i++) expect((await reportAllowed("user-1", now + i)).ok).toBe(true);
    expect((await reportAllowed("user-1", now + 10)).ok).toBe(false);
    expect((await reportAllowed("user-2", now + 10)).ok).toBe(true);
  });
  it("stops an account at 20 in a day even across hours", async () => {
    const day = Date.UTC(2026, 11, 26, 0, 0);
    let ok = 0;
    for (let hour = 0; hour < 6; hour++) {
      for (let i = 0; i < 5; i++) if ((await reportAllowed("user-1", day + hour * 3_600_000 + i)).ok) ok++;
    }
    expect(ok).toBe(20);
  });
});

describe("emailDecision", () => {
  it("emails only when neither the account nor the screen had one recently", () => {
    expect(emailDecision({ mineLast10Min: 0, sameScreenLastHour: 0 })).toBe(true);
    expect(emailDecision({ mineLast10Min: 1, sameScreenLastHour: 0 })).toBe(false);
    expect(emailDecision({ mineLast10Min: 0, sameScreenLastHour: 2 })).toBe(false);
  });
});

describe("alertEmail", () => {
  it("names the course and screen, carries the facts and links to the row", () => {
    const m = alertEmail(facts);
    expect(m.subject).toBe("Problem reported: Cyber Pro, Module 6, topic 2");
    expect(m.text).toContain("What went wrong: Something is not working");
    expect(m.text).toContain("Who: Jane Smith (jane@example.test)");
    expect(m.text).toContain("Device: iPhone, Safari, 390 wide");
    expect(m.text).toContain("Build: 31988f5");
    expect(m.text).toContain("https://algorithmx.io/admin/problems?id=rep-1");
  });
  it("escapes the learner's words in the html", () => {
    const m = alertEmail(facts);
    expect(m.html).toContain("The &lt;Next&gt; button does nothing");
    expect(m.html).not.toContain("<Next>");
  });
});

describe("alertSupport", () => {
  it("sends to the support address and stamps the row", async () => {
    expect(await alertSupport(facts)).toBe("sent");
    expect(h.sends).toHaveLength(1);
    expect(h.sends[0].to).toBe("support@example.test");
    expect(h.updates).toHaveLength(1);
  });
  it("holds back when this account had an email in the last 10 minutes", async () => {
    h.emailedMine = 1;
    expect(await alertSupport(facts)).toBe("held");
    expect(h.sends).toHaveLength(0);
  });
  it("holds back when the same screen had an email in the last hour", async () => {
    h.emailedSame = 1;
    expect(await alertSupport(facts)).toBe("held");
    expect(h.sends).toHaveLength(0);
  });
  it("never throws when the mail fails, and leaves the row unstamped", async () => {
    h.sendFails = true;
    expect(await alertSupport(facts)).toBe("failed");
    expect(h.updates).toHaveLength(0);
  });
});

describe("reporterLine", () => {
  it("names a school pupil by first name, class and school, never by address", () => {
    const line = reporterLine({
      user: { id: "u", name: null, email: "pupil-123@pupils.invalid", role: "learner" },
      child: { id: "c", name: "Sam", familyName: "Reed", class: { id: "k", name: "4B", org: { name: "Oak Primary", slug: "oak" } } },
    });
    expect(line).toBe("Sam R, pupil in 4B at Oak Primary");
    expect(line).not.toContain("@");
  });
  it("names an adult by name and email, and a family child by the account holder", () => {
    const user = { id: "u", name: "Jane Smith", email: "jane@example.test", role: "learner" };
    expect(reporterLine({ user, child: null })).toBe("Jane Smith (jane@example.test)");
    expect(reporterLine({ user, child: { id: "c", name: "Ali", familyName: null, class: null } })).toBe("Ali, a child on Jane Smith (jane@example.test)");
    expect(reporterLine({ user: null, child: null })).toBe("Account deleted");
  });
});

describe("updateReport", () => {
  it("stamps resolvedAt on Fixed and clears it on Looking", async () => {
    const now = new Date("2026-12-26T12:00:00Z");
    await updateReport("rep-1", { status: "FIXED" }, now);
    expect(h.updateMany).toHaveBeenLastCalledWith({ where: { id: "rep-1" }, data: { status: "FIXED", resolvedAt: now } });
    await updateReport("rep-1", { status: "LOOKING", staffNote: "Checking on an iPhone" }, now);
    expect(h.updateMany).toHaveBeenLastCalledWith({ where: { id: "rep-1" }, data: { status: "LOOKING", resolvedAt: null, staffNote: "Checking on an iPhone" } });
  });
});
