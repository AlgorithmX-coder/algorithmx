import { describe, it, expect } from "vitest";
import { weeklyStreak } from "@/app/lib/weeklyStreak";
import { streakCopy, weeksBadge, type StreakLook } from "./streakCopy";

const NOW = new Date("2026-12-24T10:00:00Z"); // Thursday
const STATES = {
  brandNew: weeklyStreak([], NOW),
  threeAndTwo: weeklyStreak(["2026-12-15", "2026-12-21", "2026-12-23", "2026-12-24"], NOW),
  back: weeklyStreak(["2026-11-30", "2026-12-03", "2026-12-07", "2026-12-24"], NOW),
  away: weeklyStreak(["2026-12-07"], NOW),
  monday: weeklyStreak(["2026-12-08", "2026-12-15"], new Date("2026-12-21T07:00:00Z")),
};
const LOOKS: StreakLook[] = ["pro", "heroes"];

describe("weeksBadge", () => {
  it("hides the number until there is a run", () => {
    expect(weeksBadge(0)).toBeNull();
    expect(weeksBadge(1)).toBe("1 week in a row");
    expect(weeksBadge(2)).toBe("2 weeks in a row");
  });
});

describe("streakCopy, Cyber Pro", () => {
  it("invites a brand-new learner, with no zero", () => {
    const c = streakCopy(STATES.brandNew, "pro");
    expect(c).toEqual({
      title: "Your learning week",
      line: "Finish a topic on any day and that day lights up here.",
      badge: null,
      sentence: "Your learning week. Finish a topic on any day and that day lights up here.",
    });
  });

  it("reads as one sentence with days and weeks", () => {
    const c = streakCopy(STATES.threeAndTwo, "pro");
    expect(c.line).toBe("3 days this week");
    expect(c.badge).toBe("2 weeks in a row");
    expect(c.sentence).toBe("3 days this week, 2 weeks in a row.");
  });

  it("starts again quietly after a missed week", () => {
    const c = streakCopy(STATES.back, "pro");
    expect(c.sentence).toBe("1 day this week, 1 week in a row.");
  });

  it("keeps last week's run on a Monday morning", () => {
    expect(streakCopy(STATES.monday, "pro").sentence).toBe("A new week, 2 weeks in a row so far. Finish a topic and today lights up.");
  });
});

describe("streakCopy, Cyber Heroes", () => {
  it("invites a brand-new child", () => {
    expect(streakCopy(STATES.brandNew, "heroes")).toEqual({
      title: "My hero week",
      line: "Play any mission and today lights up!",
      badge: null,
      sentence: "My hero week. Play any mission and today lights up!",
    });
  });

  it("praises the week", () => {
    const c = streakCopy(STATES.threeAndTwo, "heroes");
    expect(c.title).toBe("My hero week");
    expect(c.line).toBe("You learnt on 3 days this week!");
    expect(c.sentence).toBe("3 days this week, 2 weeks in a row.");
  });

  it("welcomes a child back, and says nothing about the week they missed", () => {
    const c = streakCopy(STATES.back, "heroes");
    expect(c.title).toBe("Great to see you, Cyber Hero!");
    expect(c.sentence).toBe("Great to see you, Cyber Hero! 1 day this week, 1 week in a row.");
  });

  it("shows a child who is away a fresh week, with no number", () => {
    const c = streakCopy(STATES.away, "heroes");
    expect(c.badge).toBeNull();
    expect(c.line).toBe("A brand new week! Play any mission and today lights up.");
  });
});

describe("every state, every look", () => {
  for (const look of LOOKS) {
    for (const [name, s] of Object.entries(STATES)) {
      it(`${look} ${name}: no pressure, no zero, no em-dash`, () => {
        const text = Object.values(streakCopy(s, look)).filter(Boolean).join(" ");
        expect(text).not.toMatch(/\u2014|\u2013/);
        expect(text).not.toMatch(/\b0\b/);
        expect(text.toLowerCase()).not.toMatch(/\b(lose|lost|losing|break|broke|broken|miss|missed|hurry|last chance|streak|free)\b/);
      });
    }
  }
});
