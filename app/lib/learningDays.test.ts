import { describe, it, expect, vi, beforeEach } from "vitest";

const db = vi.hoisted(() => ({
  learningDay: { createMany: vi.fn(), findMany: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));
const learnerOn = vi.hoisted(() => vi.fn());
vi.mock("@/app/lib/courseCompletion", () => ({ learnerOn }));

import { readWeeklyStreak, recordLearningDay, recordResumeStep } from "./learningDays";

beforeEach(() => {
  db.learningDay.createMany.mockReset();
  db.learningDay.findMany.mockReset();
  learnerOn.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("recordLearningDay", () => {
  it("writes the UK day once, keyed on the learner", async () => {
    db.learningDay.createMany.mockResolvedValue({ count: 1 });
    // 23:30 UTC on 30 June is 00:30 on 1 July in the UK
    expect(await recordLearningDay("u1", "heroes", "child1", new Date("2026-06-30T23:30:00Z"))).toBe(true);
    expect(db.learningDay.createMany).toHaveBeenCalledWith({
      data: [{ userId: "u1", course: "heroes", learner: "child1", day: new Date("2026-07-01T00:00:00.000Z") }],
      skipDuplicates: true,
    });
  });

  it("uses an empty learner for the account holder", async () => {
    db.learningDay.createMany.mockResolvedValue({ count: 0 });
    await recordLearningDay("u1", "pro", undefined, new Date("2026-12-24T10:00:00Z"));
    expect(db.learningDay.createMany.mock.calls[0][0].data[0].learner).toBe("");
  });

  it("never throws when the database fails", async () => {
    db.learningDay.createMany.mockRejectedValue(new Error("down"));
    expect(await recordLearningDay("u1", "pro")).toBe(false);
  });

  it("refuses a missing user or an unknown course", async () => {
    expect(await recordLearningDay("", "pro")).toBe(false);
    expect(await recordLearningDay("u1", "desk" as never)).toBe(false);
    expect(db.learningDay.createMany).not.toHaveBeenCalled();
  });
});

describe("readWeeklyStreak", () => {
  it("reads only this learner's days on this course", async () => {
    db.learningDay.findMany.mockResolvedValue([
      { day: new Date("2026-12-15T00:00:00Z") },
      { day: new Date("2026-12-22T00:00:00Z") },
    ]);
    const s = await readWeeklyStreak("u1", "heroes", "child1", new Date("2026-12-24T10:00:00Z"));
    expect(db.learningDay.findMany).toHaveBeenCalledWith({ where: { userId: "u1", course: "heroes", learner: "child1" }, select: { day: true } });
    expect(s?.thisWeekDone).toBe(true);
    expect(s?.weeksOfLearning).toBe(2);
    expect(s?.weeksInARow).toBe(2);
  });

  it("is null, not an empty streak, when the read fails", async () => {
    db.learningDay.findMany.mockRejectedValue(new Error("down"));
    expect(await readWeeklyStreak("u1", "pro")).toBeNull();
  });
});

describe("recordResumeStep", () => {
  it("counts a move on Explorers or Ops for the learner on the account now (a school pupil's own child profile)", async () => {
    db.learningDay.createMany.mockResolvedValue({ count: 1 });
    learnerOn.mockResolvedValue("pupil-child-1");
    expect(await recordResumeStep("pupil-1", "explorers")).toBe(true);
    expect(learnerOn).toHaveBeenCalledWith("pupil-1");
    expect(db.learningDay.createMany.mock.calls[0][0].data[0]).toMatchObject({ userId: "pupil-1", course: "explorers", learner: "pupil-child-1" });
    learnerOn.mockResolvedValue("");
    expect(await recordResumeStep("family-1", "ops")).toBe(true);
    expect(db.learningDay.createMany.mock.calls[1][0].data[0]).toMatchObject({ userId: "family-1", course: "ops", learner: "" });
  });

  it("does not count a carried-over (legacy) place, or a course that counts elsewhere", async () => {
    expect(await recordResumeStep("u1", "explorers", true)).toBe(false);
    expect(await recordResumeStep("u1", "pro")).toBe(false);
    expect(await recordResumeStep("u1", "ai-fluent")).toBe(false);
    expect(await recordResumeStep("u1", 42)).toBe(false);
    expect(db.learningDay.createMany).not.toHaveBeenCalled();
  });

  it("never throws when the learner cannot be read", async () => {
    learnerOn.mockRejectedValue(new Error("db down"));
    expect(await recordResumeStep("u1", "ops")).toBe(false);
  });
});
