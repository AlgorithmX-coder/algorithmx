import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  userCount: vi.fn(),
  userFindMany: vi.fn(),
  enquiryCount: vi.fn(),
}));
vi.mock("@/app/lib/prisma", () => ({
  prisma: {
    user: { count: h.userCount, findMany: h.userFindMany },
    schoolEnquiry: { count: h.enquiryCount },
  },
}));
vi.mock("@/app/lib/schoolEnquiries", () => ({ listSchoolEnquiries: async () => [] }));
vi.mock("@/app/lib/cyberSecured", () => ({ INDIVIDUAL_LEARNERS_ORG_SLUG: "individual-learners" }));

import { getPeopleStats, SIGN_UP_WHERE } from "./analyticsData";

const NOW = Date.UTC(2026, 11, 5, 12);
const DAY = 86400000;

type Where = { role?: unknown; email?: unknown; createdAt?: { gte: Date }; handledAt?: null };

beforeEach(() => {
  h.userCount.mockReset();
  h.userFindMany.mockReset();
  h.enquiryCount.mockReset();
});

describe("getPeopleStats", () => {
  it("counts sign-ups, pupils and enquiries, and buckets the last twelve weeks", async () => {
    h.userCount.mockImplementation(async ({ where }: { where: Where }) => {
      if (where.role === "pupil") return 40;
      return where.createdAt ? 7 : 120;
    });
    h.userFindMany.mockResolvedValue([
      { createdAt: new Date(NOW - 1 * DAY) },
      { createdAt: new Date(NOW - 2 * DAY) },
      { createdAt: new Date(NOW - 8 * DAY) },
      { createdAt: new Date(NOW - 80 * DAY) },
    ]);
    h.enquiryCount.mockImplementation(async ({ where }: { where: Where }) => {
      if (where.handledAt === null) return 2;
      return where.createdAt ? 3 : 9;
    });

    const s = await getPeopleStats(NOW);
    expect(s.signUps).toEqual({ last30: 7, allTime: 120, series: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2] });
    expect(s.pupils).toBe(40);
    expect(s.enquiries).toEqual({ last30: 3, allTime: 9, waiting: 2 });
  });

  it("leaves out staff, pupils and the CI smoke accounts from sign-ups", async () => {
    h.userCount.mockResolvedValue(0);
    h.userFindMany.mockResolvedValue([]);
    h.enquiryCount.mockResolvedValue(0);
    await getPeopleStats(NOW);
    expect(SIGN_UP_WHERE).toEqual({ role: { notIn: ["staff", "pupil"] }, email: { not: { endsWith: "@algorithmx-ci.invalid" } } });
    const thirty = h.userCount.mock.calls.map(([a]) => a.where as Where).find((w) => w.createdAt);
    expect(thirty?.createdAt?.gte.getTime()).toBe(NOW - 30 * DAY);
    expect(thirty?.email).toEqual({ not: { endsWith: "@algorithmx-ci.invalid" } });
    for (const [a] of h.enquiryCount.mock.calls) expect((a.where as Where).email).toEqual({ not: { endsWith: "@algorithmx-ci.invalid" } });
  });

  it("draws a flat series when nobody signed up", async () => {
    h.userCount.mockResolvedValue(0);
    h.userFindMany.mockResolvedValue([]);
    h.enquiryCount.mockResolvedValue(0);
    const s = await getPeopleStats(NOW);
    expect(s.signUps.series).toEqual(new Array(12).fill(0));
  });
});
