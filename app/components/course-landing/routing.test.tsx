import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/* Who sees what at /ai-cleared, /ai-fluent and /cyber-awareness and at
 * /<slug>/course (owner, 2026-12-07): the root is the course landing for
 * everyone (signed out; signed in without a seat, with the buy button; with
 * a seat, with "Open the course"), and the course home lives at
 * /<slug>/course, where staff, firm admins and firm members are sent on
 * exactly as before. */

const h = vi.hoisted(() => ({
  session: null as null | { user: { id: string; email?: string } },
  entitled: false,
  cleared: null as unknown,
  fluent: null as unknown,
  awareness: null as unknown,
  adminRow: null as null | { id: string },
  staff: false,
  tester: false,
  /* Holds the course but has no enrolment yet (enrolHeldWorkplace). */
  heal: false,
  /* The AI tool on the account (AI Cleared asks for it on the first visit). */
  aiTool: "copilot" as string | null,
  /* Rows the AI Fluent upgrade guard moves (app/lib/fluentUpgrade.ts): 0 = this learner keeps edition 1. */
  upgraded: 0,
}));

vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/entitlements", () => ({ hasEntitlement: async () => h.entitled }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: async () => h.staff }));
vi.mock("@/app/lib/consumerCheckout", () => ({ testerEnrolWorkplace: async () => h.tester, enrolHeldWorkplace: async () => h.heal }));
vi.mock("@/app/lib/aiTool", () => ({ getAiTool: async () => h.aiTool }));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    orgMember: { findFirst: async () => h.adminRow },
    playbookEntry: { count: async () => 0 },
    childProfile: { findFirst: async () => null },
    enrolment: { findFirst: async () => null, updateMany: async () => ({ count: h.upgraded }) },
  },
}));
vi.mock("@/app/lib/aiCleared", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/app/lib/aiCleared")>()),
  getEnrolments: async () => ({ cleared: h.cleared, fluent: h.fluent }),
  getEnrolment: async () => h.awareness,
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));
vi.mock("@/app/components/course-landing/CourseLanding", () => ({ default: function CourseLanding() { return null; } }));
vi.mock("@/app/ai-cleared/ConsoleHome", () => ({ default: function ConsoleHome() { return null; } }));
vi.mock("@/app/ai-fluent/home/FluentHome", () => ({ default: function FluentHome() { return null; } }));

import AiClearedLanding from "@/app/ai-cleared/page";
import AiFluentLanding from "@/app/ai-fluent/page";
import CyberAwarenessLanding from "@/app/cyber-awareness/page";
import AiClearedHome from "@/app/ai-cleared/course/page";
import AiFluentCoursePage from "@/app/ai-fluent/course/page";
import CyberAwarenessHome from "@/app/cyber-awareness/course/page";
/* The AI Fluent course page reads ?tool= (a pick whose save failed), so it
 * takes the page props; called bare here, as the other two are. */
const AiFluentHome = (props: { searchParams: Promise<Record<string, string>> } = { searchParams: Promise.resolve({}) }) => AiFluentCoursePage(props);

const HOUSE = { slug: "algorithmx-individual-learners", name: "your workplace", contactName: null, contactRole: null, profile: null };
const FIRM = { slug: "marlow-fenwick", name: "Marlow Fenwick LLP", contactName: null, contactRole: null, profile: null };
/* `tool` is AI Fluent's answer to its first question; the other courses never read it. */
const enrolment = (org = HOUSE) => ({ id: "e1", track: "GENERAL", trackChangedAt: null, completedAt: null, tool: "copilot" as string | null, modules: [], org, user: { name: "Sam Lee", email: "sam@example.test" } });

const PAGES = [
  ["ai-cleared", AiClearedLanding, AiClearedHome, (e: unknown) => (h.cleared = e)],
  ["ai-fluent", AiFluentLanding, AiFluentHome, (e: unknown) => (h.fluent = e)],
  ["cyber-awareness", CyberAwarenessLanding, CyberAwarenessHome, (e: unknown) => (h.awareness = e)],
] as const;

type El = ReactElement<{ slug?: string; signedIn?: boolean; hasCourse?: boolean; modules?: unknown[]; course?: string; tool?: string }>;
const typeName = (el: El) => (el.type as { name?: string }).name;

beforeEach(() => {
  Object.assign(h, { session: null, entitled: false, cleared: null, fluent: null, awareness: null, adminRow: null, staff: false, tester: false, heal: false, aiTool: "copilot" });
});

describe.each(PAGES)("%s", (slug, Landing, Course, seat) => {
  describe("the landing, /" + slug, () => {
    it("shows the landing to someone signed out, with no redirect", async () => {
      const el = (await Landing()) as El;
      expect(typeName(el)).toBe("CourseLanding");
      expect(el.props.slug).toBe(slug);
      expect(el.props.signedIn).toBeUndefined();
      expect(el.props.hasCourse).toBeUndefined();
      expect(el.props.modules?.length).toBeGreaterThan(0);
    });

    it("shows the landing, as a buyer, to someone signed in with no seat", async () => {
      h.session = { user: { id: "u1", email: "sam@example.test" } };
      const el = (await Landing()) as El;
      expect(typeName(el)).toBe("CourseLanding");
      expect(el.props.signedIn).toBe(true);
      expect(el.props.hasCourse).toBe(false);
    });

    it("shows the landing, with the way in, to someone with a seat", async () => {
      h.session = { user: { id: "u1" } };
      h.entitled = true;
      seat(enrolment());
      const el = (await Landing()) as El;
      expect(typeName(el)).toBe("CourseLanding");
      expect(el.props.signedIn).toBe(true);
      expect(el.props.hasCourse).toBe(true);
    });

    it("counts an enrolment alone as holding the course", async () => {
      h.session = { user: { id: "u1" } };
      seat(enrolment(FIRM));
      const el = (await Landing()) as El;
      expect(el.props.hasCourse).toBe(true);
    });

    it("never redirects, not even staff or a firm admin", async () => {
      h.session = { user: { id: "u1" } };
      h.staff = true;
      h.adminRow = { id: "m1" };
      h.tester = true;
      const el = (await Landing()) as El;
      expect(typeName(el)).toBe("CourseLanding");
    });
  });

  describe("the course, /" + slug + "/course", () => {
    it("sends someone signed out to the course sign-in, coming back here", async () => {
      await expect(Course()).rejects.toThrow(`redirect /${slug}/login?callbackUrl=%2F${slug}%2Fcourse`);
    });

    it("gives the tester grant first while it is on, then reopens the course", async () => {
      h.session = { user: { id: "u1" } };
      h.tester = true;
      await expect(Course()).rejects.toThrow(`redirect /${slug}/course`);
    });

    it("opens a course they hold but were never enrolled on, rather than selling it to them", async () => {
      h.session = { user: { id: "u1" } };
      h.entitled = true;
      h.heal = true;
      await expect(Course()).rejects.toThrow(new RegExp(`redirect /${slug}/course$`));
    });

    it("sends someone with no seat and no tester grant to the buy page", async () => {
      h.session = { user: { id: "u1" } };
      await expect(Course()).rejects.toThrow(new RegExp(`redirect /purchase/${slug}$`));
    });

    it("opens the course home for someone with a seat", async () => {
      h.session = { user: { id: "u1" } };
      h.entitled = true;
      seat(enrolment());
      const el = (await Course()) as El;
      /* AI Fluent has its own home, design A "The Route" (owner, 2026-12-09). */
      expect(typeName(el)).toBe(slug === "ai-fluent" ? "FluentHome" : "ConsoleHome");
      if (slug !== "ai-fluent") expect(el.props.course ?? "ai-cleared").toBe(slug);
    });

    if (slug === "ai-fluent") {
      it("sends an edition 1 learner who never began to the picker, once the guard moves their row", async () => {
        h.session = { user: { id: "u1" } };
        h.entitled = true;
        seat(enrolment());
        h.upgraded = 1;
        try {
          await expect(Course()).rejects.toThrow("redirect /ai-fluent/start");
        } finally {
          h.upgraded = 0;
        }
      });
    }
  });
});

describe("the firm routes keep their order on /<slug>/course", () => {
  beforeEach(() => {
    h.session = { user: { id: "u1" } };
  });

  it("AI Cleared sends staff, then firm admins, then firm members on", async () => {
    h.staff = true;
    h.adminRow = { id: "m1" };
    await expect(AiClearedHome()).rejects.toThrow("redirect /ai-cleared/ops");
    h.staff = false;
    await expect(AiClearedHome()).rejects.toThrow("redirect /cyber-secured/admin");
    h.adminRow = null;
    h.fluent = enrolment(FIRM);
    await expect(AiClearedHome()).rejects.toThrow("redirect /cyber-secured");
  });

  it("AI Fluent sends firm members, then firm admins, then staff on", async () => {
    h.cleared = enrolment(FIRM);
    h.adminRow = { id: "m1" };
    h.staff = true;
    await expect(AiFluentHome()).rejects.toThrow("redirect /cyber-secured");
    h.cleared = null;
    await expect(AiFluentHome()).rejects.toThrow("redirect /cyber-secured/admin");
    h.adminRow = null;
    await expect(AiFluentHome()).rejects.toThrow("redirect /admin/firms");
  });

  it("someone who bought one course for themselves is sent to the buy page of another, and shown its landing as a buyer", async () => {
    h.cleared = enrolment(HOUSE);
    await expect(AiFluentHome()).rejects.toThrow(new RegExp("redirect /purchase/ai-fluent$"));
    const el = (await AiFluentLanding()) as El;
    expect(typeName(el)).toBe("CourseLanding");
    expect(el.props.signedIn).toBe(true);
    expect(el.props.hasCourse).toBe(false);
  });
});

describe("AI Fluent asks which AI tool they use first (owner, 2026-12-09)", () => {
  const sp = (q: Record<string, string> = {}) => ({ searchParams: Promise.resolve(q) });
  beforeEach(() => {
    h.session = { user: { id: "u1" } };
    h.entitled = true;
  });

  it("sends an individual who has not answered to the question", async () => {
    h.fluent = { ...enrolment(), tool: null };
    await expect(AiFluentHome(sp())).rejects.toThrow(/redirect \/ai-fluent\/tool$/);
  });

  it("asks a firm learner the same question", async () => {
    h.fluent = { ...enrolment(FIRM), tool: null };
    await expect(AiFluentHome(sp())).rejects.toThrow(/redirect \/ai-fluent\/tool$/);
  });

  it("opens the course on the tool saved on the account, which beats one in the address", async () => {
    h.fluent = { ...enrolment(), tool: "gemini" };
    const el = (await AiFluentHome(sp({ tool: "chatgpt" }))) as El;
    expect(typeName(el)).toBe("FluentHome");
    expect(el.props.tool).toBe("gemini");
  });

  it("lets someone whose save failed in, on the tool they picked", async () => {
    h.fluent = { ...enrolment(), tool: null };
    const el = (await AiFluentHome(sp({ tool: "claude" }))) as El;
    expect(el.props.tool).toBe("claude");
    await expect(AiFluentHome(sp({ tool: "not-a-tool" }))).rejects.toThrow(/redirect \/ai-fluent\/tool$/);
  });

  it("AI Cleared asks on the first visit, from the account's tool, never the enrolment's", async () => {
    h.cleared = { ...enrolment(), tool: "gemini" };
    h.aiTool = null;
    await expect(AiClearedHome()).rejects.toThrow("redirect /ai-cleared/tool?back=%2Fai-cleared%2Fcourse");
    h.aiTool = "claude";
    const cleared = (await AiClearedHome()) as El;
    expect(typeName(cleared)).toBe("ConsoleHome");
    /* The saved tool drives the aside's practice window. */
    expect(cleared.props.tool).toBe("claude");
  });

  it("never asks on Cyber Awareness", async () => {
    h.awareness = { ...enrolment(), tool: null };
    h.aiTool = null;
    const awareness = (await CyberAwarenessHome()) as El;
    expect(typeName(awareness)).toBe("ConsoleHome");
    expect(awareness.props.tool).toBeUndefined();
  });
});
