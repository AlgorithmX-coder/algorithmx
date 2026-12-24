import { describe, it, expect } from "vitest";
import { weeklyStreak } from "@/app/lib/weeklyStreak";
import { streakCopy, weeksInARowLabel, weeksLearnedLabel, type StreakLook } from "./streakCopy";

const NOW = new Date("2026-12-24T10:00:00Z"); // Thursday; this week began Monday 21 December
const STATES = {
  brandNew: weeklyStreak([], NOW),
  firstWeekDone: weeklyStreak(["2026-12-22"], NOW),
  // Heroes: five weeks learned, with a two-week holiday in the middle
  fiveWithHoliday: weeklyStreak(["2026-11-04", "2026-11-17", "2026-11-25", "2026-12-15", "2026-12-23"], NOW),
  // Pro: three weeks in a row, this week done
  threeInARow: weeklyStreak(["2026-12-09", "2026-12-16", "2026-12-23"], NOW),
  // learnt before, missed last week, nothing yet this week
  backNotDone: weeklyStreak(["2026-11-25", "2026-12-02", "2026-12-09"], NOW),
  // the same learner once this week is done
  backDone: weeklyStreak(["2026-11-25", "2026-12-02", "2026-12-09", "2026-12-24"], NOW),
  // Monday morning, last week done, nothing yet this week
  monday: weeklyStreak(["2026-12-08", "2026-12-15"], new Date("2026-12-21T07:00:00Z")),
};
const LOOKS: StreakLook[] = ["pro", "heroes"];

describe("labels", () => {
  it("hide the number until it is at least 1", () => {
    expect(weeksLearnedLabel(0)).toBeNull();
    expect(weeksLearnedLabel(1)).toBe("1 week learned");
    expect(weeksLearnedLabel(5)).toBe("5 weeks learned");
    expect(weeksInARowLabel(0)).toBeNull();
    expect(weeksInARowLabel(1)).toBe("1 week in a row");
    expect(weeksInARowLabel(3)).toBe("3 weeks in a row");
  });
});

describe("Cyber Heroes", () => {
  const c = (k: keyof typeof STATES) => streakCopy(STATES[k], "heroes");

  it("invites a brand-new child, with no zero", () => {
    expect(c("brandNew")).toEqual({
      title: "My learning weeks",
      badge: null,
      line: "Play your first mission and this week lights up!",
      sentence: "My learning weeks. Play your first mission and this week lights up!",
    });
  });

  it("tells a child their first week is done", () => {
    expect(c("firstWeekDone")).toEqual({
      title: "1 week learned",
      badge: null,
      line: "This week is done. See you next week!",
      sentence: "1 week learned. This week is done. See you next week!",
    });
  });

  it("counts every week learned, holidays and all", () => {
    expect(c("fiveWithHoliday").sentence).toBe("5 weeks learned. This week is done. See you next week!");
  });

  it("keeps the count after a missed week and says nothing about it", () => {
    expect(c("backNotDone")).toEqual({
      title: "3 weeks learned",
      badge: null,
      line: "This week's mission is ready when you are.",
      sentence: "3 weeks learned. This week's mission is ready when you are.",
    });
    expect(c("backDone").title).toBe("4 weeks learned");
  });

  it("never says in a row", () => {
    for (const s of Object.values(STATES)) expect(Object.values(streakCopy(s, "heroes")).join(" ")).not.toMatch(/in a row/);
  });
});

describe("Cyber Pro", () => {
  const c = (k: keyof typeof STATES) => streakCopy(STATES[k], "pro");

  it("invites a brand-new learner, with no zero", () => {
    expect(c("brandNew")).toEqual({
      title: "Your learning weeks",
      badge: null,
      line: "Finish your first topic and this week lights up.",
      sentence: "Your learning weeks. Finish your first topic and this week lights up.",
    });
  });

  it("says this week is done once it is", () => {
    expect(c("firstWeekDone")).toEqual({
      title: "Your learning weeks",
      badge: "1 week in a row",
      line: "This week is done.",
      sentence: "1 week in a row. This week is done.",
    });
    expect(c("threeInARow").sentence).toBe("3 weeks in a row. This week is done.");
  });

  it("holds the run through this week", () => {
    expect(c("monday").sentence).toBe("2 weeks in a row. Finish a topic this week and it lights up.");
  });

  it("starts again quietly after a missed week", () => {
    expect(c("backNotDone")).toEqual({
      title: "Your learning weeks",
      badge: null,
      line: "Finish a topic this week and it lights up.",
      sentence: "Your learning weeks. Finish a topic this week and it lights up.",
    });
    expect(c("backDone").sentence).toBe("1 week in a row. This week is done.");
  });
});

describe("every state, every look", () => {
  for (const look of LOOKS) {
    for (const [name, s] of Object.entries(STATES)) {
      it(`${look} ${name}: no pressure, no zero, no days, no em-dash`, () => {
        const text = Object.values(streakCopy(s, look)).filter(Boolean).join(" ");
        expect(text).not.toMatch(/\u2014|\u2013/);
        expect(text).not.toMatch(/\b0\b/);
        expect(text.toLowerCase()).not.toMatch(/\b(days?|daily|today|lose|lost|losing|break|broke|broken|miss|missed|hurry|last chance|streak|free)\b/);
      });
    }
  }
});
