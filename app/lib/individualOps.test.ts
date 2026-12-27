import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/lib/prisma", () => ({ prisma: {} }));

import { lastActiveOf } from "./individualOps";

const d = (s: string) => new Date(s);
const none = {
  lastSignInAt: null,
  children: [],
  proProgress: [],
  deskProgress: [],
  courseUnitCompletions: [],
  resumePoints: [],
  learningDays: [],
  enrolments: [],
};

describe("lastActiveOf", () => {
  it("is null for someone who has never signed in or saved anything", () => {
    expect(lastActiveOf(none)).toBeNull();
  });

  it("counts a sign-in on its own (an Ops learner with no saves yet)", () => {
    expect(lastActiveOf({ ...none, lastSignInAt: d("2026-12-24T10:00:00Z") })).toEqual(d("2026-12-24T10:00:00Z"));
  });

  it("counts saves from Ops/Explorers, Desk Ready and the workplace courses", () => {
    expect(lastActiveOf({ ...none, courseUnitCompletions: [{ completedAt: d("2026-12-20T09:00:00Z") }] })).toEqual(d("2026-12-20T09:00:00Z"));
    expect(lastActiveOf({ ...none, resumePoints: [{ updatedAt: d("2026-12-21T09:00:00Z") }] })).toEqual(d("2026-12-21T09:00:00Z"));
    expect(lastActiveOf({ ...none, deskProgress: [{ completedAt: d("2026-12-22T09:00:00Z") }] })).toEqual(d("2026-12-22T09:00:00Z"));
    expect(lastActiveOf({ ...none, enrolments: [{ modules: [{ updatedAt: d("2026-12-23T09:00:00Z") }] }] })).toEqual(d("2026-12-23T09:00:00Z"));
  });

  it("picks the newest of everything", () => {
    expect(
      lastActiveOf({
        ...none,
        lastSignInAt: d("2026-12-01T00:00:00Z"),
        children: [{ progress: [{ updatedAt: d("2026-12-10T00:00:00Z") }] }],
        proProgress: [{ completedAt: d("2026-12-05T00:00:00Z") }],
        learningDays: [{ day: d("2026-12-25T00:00:00Z") }],
      }),
    ).toEqual(d("2026-12-25T00:00:00Z"));
  });
});
