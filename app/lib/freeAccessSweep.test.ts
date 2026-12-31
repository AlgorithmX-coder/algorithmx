import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SweepAction } from "./individualDeleteRule";

/* The sweep's own steps against a fake database: who is listed, that a
 * stale list does nothing, that accounts go through the single delete with
 * freeOnly, and that a kept account loses only its free courses. Who counts
 * as free is pinned in individualSweepRule.test.ts. */

const h = vi.hoisted(() => ({
  people: new Map<string, { email: string; action: SweepAction }>(),
  findManyWhere: null as unknown,
  deleted: [] as { id: string; opts: unknown }[],
  entDeletes: [] as unknown[],
  deleteFails: new Set<string>(),
}));

vi.mock("@/app/lib/prisma", () => {
  const tx = { entitlement: { deleteMany: async (a: unknown) => void h.entDeletes.push(a) } };
  return {
    prisma: {
      user: {
        findMany: async ({ where }: { where: unknown }) => {
          h.findManyWhere = where;
          return [...h.people.keys()].map((id) => ({ id }));
        },
      },
      $transaction: async (fn: (t: unknown) => unknown) => fn(tx),
    },
  };
});
vi.mock("@/app/lib/individualDelete", () => ({
  sweepActionFor: async (_db: unknown, id: string) => h.people.get(id) ?? null,
  deleteIndividual: async (id: string, _actor: string, opts: unknown) => {
    h.deleted.push({ id, opts });
    if (h.deleteFails.has(id)) return { ok: false, status: 409, message: "This person has paid by card, so the account was kept." };
    return { ok: true, email: h.people.get(id)!.email, courses: [], paid: false, deleted: {}, consumerPurchaseKept: 0 };
  },
}));

const { planFreeAccessSweep, planIds, runFreeAccessSweep } = await import("./freeAccessSweep");

const ops = { slug: "cyberstart", name: "Cyber Ops" };
const pro = { slug: "cyberstart-pro", name: "Cyber Pro" };

beforeEach(() => {
  h.people.clear();
  h.deleted = [];
  h.entDeletes = [];
  h.deleteFails.clear();
  h.people.set("u1", { email: "tester1@example.com", action: { kind: "delete-account", free: [ops] } });
  h.people.set("u2", { email: "buyer@example.com", action: { kind: "remove-courses", free: [pro], why: "Has paid by card, so the account stays" } });
  h.people.set("u3", { email: "owner@example.com", action: { kind: "keep-staff", free: [ops] } });
  h.people.set("u4", { email: "paid-only@example.com", action: { kind: "none" } });
});

describe("planFreeAccessSweep", () => {
  it("leaves out pupils and the site's test accounts, and lists only free holders", async () => {
    const plan = await planFreeAccessSweep("u3");
    expect(h.findManyWhere).toMatchObject({ role: { not: "pupil" }, email: { not: { endsWith: "@algorithmx-ci.invalid" } } });
    expect(plan.deleteAccounts.map((r) => r.email)).toEqual(["tester1@example.com"]);
    expect(plan.removeCourses).toEqual([{ id: "u2", email: "buyer@example.com", courses: ["Cyber Pro"], why: "Has paid by card, so the account stays" }]);
    expect(plan.keptStaff.map((r) => r.email)).toEqual(["owner@example.com"]);
    expect(planIds(plan)).toEqual(["u1", "u2"]);
  });
});

describe("runFreeAccessSweep", () => {
  it("does nothing when the list on the page is out of date", async () => {
    const res = await runFreeAccessSweep("u3", ["u1"]);
    expect(res.ok).toBe(false);
    expect(h.deleted).toEqual([]);
    expect(h.entDeletes).toEqual([]);
  });

  it("deletes free accounts with freeOnly and removes only free courses from kept ones", async () => {
    const res = await runFreeAccessSweep("u3", ["u2", "u1"]);
    expect(res).toEqual({ ok: true, deleted: ["tester1@example.com"], coursesRemoved: [{ email: "buyer@example.com", courses: ["Cyber Pro"] }], failed: [] });
    expect(h.deleted).toEqual([{ id: "u1", opts: { freeOnly: true } }]);
    expect(h.entDeletes).toEqual([{ where: { userId: "u2", source: { in: ["MANUAL", "PURCHASE"] }, product: { slug: { in: ["cyberstart-pro"] } } } }]);
  });

  it("reports someone who paid in the meantime instead of deleting them", async () => {
    h.deleteFails.add("u1");
    const res = await runFreeAccessSweep("u3", ["u1", "u2"]);
    expect(res.ok && res.failed).toEqual([{ email: "tester1@example.com", message: "This person has paid by card, so the account was kept." }]);
    expect(res.ok && res.deleted).toEqual([]);
  });
});
