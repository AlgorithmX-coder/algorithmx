import { beforeEach, describe, expect, it, vi } from "vitest";

/* Joining by the school's teacher link sends the teacher the welcome guide,
   and a failed send never stops them joining. */

const h = vi.hoisted(() => ({
  member: null as null | { role: string },
  sent: [] as { to: string; subject: string; html: string; from?: string; replyTo?: string }[],
  failSend: false,
  upserts: 0,
}));

vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    schoolProfile: {
      findUnique: async () => ({ orgId: "org1", kind: "SCHOOL", staffLinkDomain: null, org: { name: "Oakfield Primary", revokedAt: null, trialExpiresAt: null } }),
    },
    user: { findUnique: async () => ({ email: "new.teacher@oakfield.test", role: "learner" }) },
    orgMember: {
      findUnique: async () => h.member,
      upsert: async () => { h.upserts++; return {}; },
    },
  },
}));
vi.mock("@/app/lib/resend", () => ({
  sendEmail: async (m: { to: string; subject: string; html: string; from?: string; replyTo?: string }) => {
    if (h.failSend) throw new Error("mail down");
    h.sent.push(m);
    return { ok: true };
  },
}));
vi.mock("@/app/lib/schoolHead", () => ({ licenceHolder: async () => null }));

import { joinByStaffLink } from "./staffLink";

beforeEach(() => {
  h.member = null; h.sent = []; h.failSend = false; h.upserts = 0;
});

describe("joining by the teacher link", () => {
  it("joins and sends the teacher the welcome guide", async () => {
    const v = await joinByStaffLink({ token: "staff-abc", userId: "u1", origin: "https://algorithmx.io" });
    expect(v.state).toBe("ready");
    expect(h.upserts).toBe(1);
    expect(h.sent).toHaveLength(1);
    expect(h.sent[0].to).toBe("new.teacher@oakfield.test");
    expect(h.sent[0].subject).toContain("Welcome to AlgorithmX at Oakfield Primary");
    expect(h.sent[0].html).toContain("https://algorithmx.io/schools/classes");
    expect(h.sent[0].from).toBe("AlgorithmX <admissions@algorithmx.co.uk>");
    expect(h.sent[0].replyTo).toBe("admissions@algorithmx.co.uk");
  });

  it("still joins when the email cannot be sent", async () => {
    h.failSend = true;
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const v = await joinByStaffLink({ token: "staff-abc", userId: "u1", origin: "https://algorithmx.io" });
    expect(v.state).toBe("ready");
    expect(h.upserts).toBe(1);
    err.mockRestore();
  });

  it("sends nothing to somebody who is a teacher there already", async () => {
    h.member = { role: "MANAGER" };
    const v = await joinByStaffLink({ token: "staff-abc", userId: "u1", origin: "https://algorithmx.io" });
    expect(v.state).toBe("already");
    expect(h.sent).toHaveLength(0);
  });
});
