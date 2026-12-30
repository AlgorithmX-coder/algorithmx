import { beforeEach, describe, expect, it, vi } from "vitest";

/* The route and deleteIndividual together, against a fake Prisma that
 * records every delete. The real-database version, which counts the rows
 * left behind, is app/lib/individualDelete.db.test.ts. */

type Person = {
  id: string;
  email: string;
  role: string;
  entitlements: { source: string; product: { name: string } }[];
  children: { id: string; classId: string | null; class: { org: { name: string } } | null }[];
  classesTaught: { org: { name: string } }[];
  orgMemberships: { org: { name: string; school: { orgId: string } | null } }[];
  seats: { org: { name: string } }[];
  enrolments: { id: string; org: { name: string; slug: string } }[];
  consumerPurchases: { refundedAt: Date | null }[];
  _count: { teacherInvites: number };
};

const h = vi.hoisted(() => ({
  session: null as null | { user: { id: string; email?: string; name?: string } },
  staff: false,
  people: new Map<string, unknown>(),
  deletes: [] as { model: string; where: unknown }[],
  detached: [] as { where: unknown; data: unknown; before: number }[],
  alerts: [] as unknown[],
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/aiClearedStaff", () => ({
  isStaffUser: async () => h.staff,
  staffEmails: () => new Set(["owner@algorithmx.test"]),
}));
vi.mock("@/app/lib/opsAlert", () => ({ opsAlert: async (a: unknown) => void h.alerts.push(a) }));
vi.mock("@/app/lib/prisma", () => {
  const model = (name: string) => ({
    deleteMany: async ({ where }: { where: unknown }) => {
      h.deletes.push({ model: name, where });
      return { count: 1 };
    },
  });
  const MODELS = [
    "modelCall", "fluentNote", "playbookEntry", "sandboxAttempt", "moduleProgress", "certificate", "enrolment", "entitlement",
    "problemReport", "progress", "opsFinding", "opsResume", "childProfile", "proProgress", "proSavedTopic", "deskProgress",
    "deskOffice", "resumePoint", "learningDay", "courseUnitCompletion", "courseCertificate", "session", "account",
    "passwordResetToken", "userPreference", "packShareLink", "verificationToken", "pendingSignup", "waitlistEntry",
  ];
  const tx: Record<string, unknown> = Object.fromEntries(MODELS.map((m) => [m, model(m)]));
  tx.consumerPurchase = {
    updateMany: async (args: { where: unknown; data: unknown }) => {
      h.detached.push({ ...args, before: h.deletes.filter((d) => d.model === "user").length });
      return { count: 1 };
    },
  };
  tx.user = {
    findUnique: async ({ where }: { where: { id: string } }) => h.people.get(where.id) ?? null,
    delete: async ({ where }: { where: { id: string } }) => {
      h.deletes.push({ model: "user", where });
      return {};
    },
  };
  return { prisma: { ...tx, $transaction: async (fn: (t: unknown) => unknown) => fn(tx) } };
});

import { POST } from "./route";

const person = (over: Partial<Person> = {}): Person => ({
  id: "u-free",
  email: "sam@home.test",
  role: "learner",
  entitlements: [{ source: "MANUAL", product: { name: "Desk Ready" } }, { source: "MANUAL", product: { name: "Cyber Heroes" } }],
  children: [{ id: "c-1", classId: null, class: null }],
  classesTaught: [],
  orgMemberships: [],
  seats: [],
  enrolments: [{ id: "e-1", org: { name: "your workplace", slug: "algorithmx-individual-learners" } }],
  consumerPurchases: [],
  _count: { teacherInvites: 0 },
  ...over,
});

const req = (body: unknown) =>
  new Request("http://localhost/api/admin/individuals/delete", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) as unknown as Parameters<typeof POST>[0];

async function refused(p: Person, status = 409, extra: Record<string, unknown> = {}) {
  h.people.set(p.id, p);
  const res = await POST(req({ userId: p.id, ...extra }));
  expect(res.status).toBe(status);
  expect(h.deletes).toHaveLength(0);
  expect(h.detached).toHaveLength(0);
  expect(h.alerts).toHaveLength(0);
  return ((await res.json()) as { error: string }).error;
}

beforeEach(() => {
  h.session = { user: { id: "staff-1", email: "staff@algorithmx.test" } };
  h.staff = true;
  h.people = new Map();
  h.deletes = [];
  h.detached = [];
  h.alerts = [];
});

describe("POST /api/admin/individuals/delete", () => {
  it("is for staff only", async () => {
    h.people.set("u-free", person());
    h.session = null;
    expect((await POST(req({ userId: "u-free" }))).status).toBe(401);
    h.session = { user: { id: "learner-1" } };
    h.staff = false;
    expect((await POST(req({ userId: "u-free" }))).status).toBe(403);
    expect(h.deletes).toHaveLength(0);
  });

  it("needs a user id", async () => {
    expect((await POST(req({}))).status).toBe(400);
    expect((await POST(req({ userId: "" }))).status).toBe(400);
  });

  it("says when the account does not exist", async () => {
    expect((await POST(req({ userId: "nobody" }))).status).toBe(404);
  });

  it("refuses staff, by role or by the staff list", async () => {
    expect(await refused(person({ id: "u-s", role: "staff" }))).toMatch(/staff account/);
    expect(await refused(person({ id: "u-o", email: "Owner@AlgorithmX.test" }))).toMatch(/staff account/);
  });

  it("refuses your own account", async () => {
    expect(await refused(person({ id: "staff-1", role: "learner" }))).toBe("You cannot delete your own account.");
  });

  it("refuses a school pupil or teacher, and a firm's member", async () => {
    expect(await refused(person({ id: "u-p", role: "pupil", children: [{ id: "c-9", classId: "k-1", class: { org: { name: "Oakwood Primary" } } }] }))).toMatch(/pupil at Oakwood Primary.*Schools/);
    expect(await refused(person({ id: "u-t", classesTaught: [{ org: { name: "Oakwood Primary" } }] }))).toMatch(/teacher at Oakwood Primary.*Schools/);
    expect(await refused(person({ id: "u-f", orgMemberships: [{ org: { name: "Kestrel Legal", school: null } }] }))).toMatch(/Kestrel Legal.*Firms/);
    expect(await refused(person({ id: "u-e", enrolments: [{ id: "e-2", org: { name: "Kestrel Legal", slug: "kestrel" } }] }))).toMatch(/Kestrel Legal.*Firms/);
  });

  const buyer = () => person({ id: "u-b", entitlements: [{ source: "PURCHASE", product: { name: "Cyber Pro" } }], consumerPurchases: [{ refundedAt: null }] });

  it("asks for confirmation before deleting anyone who has paid", async () => {
    const msg = "This person has paid. Confirm you want to delete a paying customer.";
    expect(await refused(buyer())).toBe(msg);
    expect(await refused(buyer(), 409, { confirmPaid: false })).toBe(msg);
    expect(await refused(person({ id: "u-c", consumerPurchases: [{ refundedAt: new Date() }] }))).toBe(msg);
    expect(await refused(buyer(), 400, { confirmPaid: "yes" })).toBe("Bad request.");
  });

  it("deletes a paying customer once confirmed, and keeps the payment record", async () => {
    h.people.set("u-b", buyer());
    const res = await POST(req({ userId: "u-b", confirmPaid: true }));
    expect(res.status).toBe(200);
    expect(h.deletes.map((d) => d.model)).toContain("user");
    expect(h.deletes.map((d) => d.model)).not.toContain("consumerPurchase");
    /* Detached, and before the account itself goes. */
    expect(h.detached).toEqual([{ where: { userId: "u-b" }, data: { userId: null }, before: 0 }]);
    expect(h.alerts).toEqual([
      { what: "Account deleted", detail: { user: "sam@home.test", by: "staff@algorithmx.test", courses: ["Cyber Pro"], paid: true } },
    ]);
  });

  it("does not let the confirmation override any other refusal", async () => {
    expect(await refused(person({ id: "u-s", role: "staff" }), 409, { confirmPaid: true })).toMatch(/staff account/);
  });

  it("deletes a free individual and everything in their account, then logs it", async () => {
    h.people.set("u-free", person());
    const res = await POST(req({ userId: "u-free" }));
    expect(res.status).toBe(200);

    const models = h.deletes.map((d) => d.model);
    expect(models).toEqual([
      "modelCall", "fluentNote", "playbookEntry", "sandboxAttempt", "moduleProgress", "certificate", "enrolment", "entitlement",
      "problemReport", "progress", "opsFinding", "opsResume", "childProfile", "proProgress", "proSavedTopic", "deskProgress",
      "deskOffice", "resumePoint", "learningDay", "courseUnitCompletion", "courseCertificate", "session", "account",
      "passwordResetToken", "userPreference", "packShareLink", "verificationToken", "pendingSignup", "waitlistEntry", "user",
    ]);
    const where = (m: string) => h.deletes.find((d) => d.model === m)!.where;
    /* Every delete is scoped to this one person: their id, their
       enrolments, their children, or their address. */
    expect(where("entitlement")).toEqual({ userId: "u-free" });
    expect(where("moduleProgress")).toEqual({ enrolmentId: { in: ["e-1"] } });
    expect(where("progress")).toEqual({ childProfileId: { in: ["c-1"] } });
    expect(where("problemReport")).toEqual({ OR: [{ userId: "u-free" }, { childProfileId: { in: ["c-1"] } }] });
    expect(where("packShareLink")).toEqual({ createdById: "u-free" });
    expect(where("pendingSignup")).toEqual({ email: "sam@home.test" });
    expect(where("verificationToken")).toEqual({ identifier: "sam@home.test" });
    expect(where("user")).toEqual({ id: "u-free" });

    expect(h.alerts).toEqual([
      { what: "Account deleted", detail: { user: "sam@home.test", by: "staff@algorithmx.test", courses: ["Desk Ready", "Cyber Heroes"], paid: false } },
    ]);
  });
});
