import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  byAddress: null as null | { inviteToken: string; org: { name: string; revokedAt: Date | null; trialExpiresAt: Date | null } },
  byToken: null as null | { claimedAt: Date | null; org: { name: string; revokedAt: Date | null; trialExpiresAt: Date | null } },
  staff: null as null | { orgName: string; closed: boolean },
  asked: [] as string[],
}));

vi.mock("@/app/lib/prisma", () => ({ prisma: {
  teacherInvite: {
    findFirst: async () => { h.asked.push("address"); return h.byAddress; },
    findUnique: async () => { h.asked.push("token"); return h.byToken; },
  },
} }));
vi.mock("@/app/lib/staffLink", () => ({ findStaffLink: async () => { h.asked.push("staff"); return h.staff; } }));

import { INVITE_COOKIE, findPendingSchoolInvite } from "./pendingSchoolInvite";
import { INVITE_COOKIE_NAME, clearedInviteCookie, inviteCookie } from "@/app/schools/join/[token]/inviteCookie";

const open = { name: "Taylor Road Primary School", revokedAt: null, trialExpiresAt: null };

beforeEach(() => {
  h.byAddress = null; h.byToken = null; h.staff = null; h.asked = [];
});

describe("an invitation that was opened but never finished", () => {
  it("is found by the address it was sent to, whatever the browser remembers", async () => {
    h.byAddress = { inviteToken: "tok-1", org: open };
    expect(await findPendingSchoolInvite("New.Teacher@school.test", null)).toEqual({ token: "tok-1", orgName: open.name });
  });

  it("is found by the staff link this browser opened", async () => {
    h.staff = { orgName: open.name, closed: false };
    expect(await findPendingSchoolInvite("someone@home.test", "staff-abc")).toEqual({ token: "staff-abc", orgName: open.name });
  });

  it("is found by a per-email token this browser opened", async () => {
    h.byToken = { claimedAt: null, org: open };
    expect(await findPendingSchoolInvite(null, "tok-2")).toEqual({ token: "tok-2", orgName: open.name });
  });

  it("is not offered once claimed, or for a school whose access is closed", async () => {
    h.byToken = { claimedAt: new Date(), org: open };
    expect(await findPendingSchoolInvite(null, "tok-2")).toBeNull();
    h.byToken = { claimedAt: null, org: { ...open, revokedAt: new Date() } };
    expect(await findPendingSchoolInvite(null, "tok-2")).toBeNull();
    h.staff = { orgName: open.name, closed: true };
    expect(await findPendingSchoolInvite(null, "staff-abc")).toBeNull();
    h.byAddress = { inviteToken: "tok-1", org: { ...open, revokedAt: new Date() } };
    expect(await findPendingSchoolInvite("a@b.test", null)).toBeNull();
  });

  it("asks nothing of the database for no token, or an absurd one", async () => {
    expect(await findPendingSchoolInvite(null, null)).toBeNull();
    expect(await findPendingSchoolInvite(null, "x".repeat(201))).toBeNull();
    expect(h.asked).toEqual([]);
  });
});

describe("the cookie the invitation page leaves", () => {
  it("has the name the server reads", () => {
    expect(INVITE_COOKIE_NAME).toBe(INVITE_COOKIE);
  });
  it("is kept to the school pages and can be cleared", () => {
    expect(inviteCookie("staff-a b", true)).toBe(`${INVITE_COOKIE}=staff-a%20b; Path=/schools; Max-Age=1209600; SameSite=Lax; Secure`);
    expect(inviteCookie("t", false)).not.toContain("Secure");
    expect(clearedInviteCookie()).toContain("Max-Age=0");
  });
});
