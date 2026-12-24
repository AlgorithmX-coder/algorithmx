import { beforeEach, describe, expect, it, vi } from "vitest";

/* The Cyber Heroes milestone certificate: the Night foil design in Cyber
 * Heroes' dress, with the name and the date from the database
 * (certificateAccess.ts, stubbed here) and the YLEA seal on every
 * milestone. */

const m = vi.hoisted(() => ({
  session: null as null | { user: { id: string } },
  grant: null as null | Record<string, unknown>,
  asked: [] as Record<string, unknown>[],
}));

vi.mock("@/app/lib/auth", () => ({ auth: vi.fn(async () => m.session) }));
vi.mock("@/app/lib/certificateAccess", () => ({
  certificateFor: vi.fn(async (args: Record<string, unknown>) => {
    m.asked.push(args);
    return m.grant;
  }),
}));

import { GET } from "./route";
import { pdfText } from "@/app/lib/pdfText";

const get = (qs: string) => GET(new Request(`http://x/api/certificate?${qs}`) as never);

describe("/api/certificate (Cyber Heroes)", { timeout: 120_000 }, () => {
  beforeEach(() => {
    m.session = { user: { id: "parent" } };
    m.grant = { ok: true, childName: "Amira", completedDate: "12 December 2026", childProfileId: "cp1" };
    m.asked = [];
  });

  it("only at a milestone week", async () => {
    expect((await get("week=7")).status).toBe(400);
  });

  it("signed out: 401", async () => {
    m.session = null;
    expect((await get("week=5")).status).toBe(401);
  });

  it("not earned: 404, and no PDF", async () => {
    m.grant = { ok: false, reason: "not_earned", error: "This one is earned at week 10." };
    const res = await get("week=10");
    expect(res.status).toBe(404);
    expect(res.headers.get("Content-Type")).not.toBe("application/pdf");
  });

  for (const [week, rank] of [[5, "Cyber Cadet"], [10, "Cyber Guardian"], [15, "Cyber Defender"], [20, "Certified Cyber Hero"]] as const) {
    it(`week ${week}: the child's name, the rank, the date, ${week} of 20 weeks and the YLEA seal`, async () => {
      const res = await get(`week=${week}&childName=Mallory`);
      expect(res.status).toBe(200);
      expect(res.headers.get("Content-Type")).toBe("application/pdf");
      const text = pdfText(await res.arrayBuffer());
      for (const s of ["CERTIFICATE OF ACHIEVEMENT", "Amira", "for achieving the rank of", rank, "12 December 2026", "WEEKS", `${week} of 20`, "Youth Learning Excellence Accreditation · CPD26-126", "Asad Jalal", "Programme Director, AlgorithmX"]) {
        expect(text, s).toContain(s);
      }
      expect(text).not.toContain("Mallory");
      expect(m.asked[0]).toMatchObject({ userId: "parent", week });
    });
  }
});
