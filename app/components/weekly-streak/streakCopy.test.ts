import { describe, it, expect } from "vitest";
import { weeklyStreak } from "@/app/lib/weeklyStreak";
import { CHILD_LOOKS, heroesStreakLabel, streakCopy, weeksInARowLabel, weeksOfLearningLabel, type StreakLook } from "./streakCopy";

const NOW = new Date("2026-12-24T10:00:00Z"); // Thursday; this week began Monday 21 December
const STATES = {
  brandNew: weeklyStreak([], NOW),
  firstWeekDone: weeklyStreak(["2026-12-22"], NOW),
  // children: five weeks of learning, with a two-week holiday in the middle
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
const LOOKS: StreakLook[] = ["pro", "heroes", "explorers", "ops"];

describe("labels", () => {
  it("hide the number until it is at least 1", () => {
    expect(weeksOfLearningLabel(0)).toBeNull();
    expect(weeksOfLearningLabel(1)).toBe("1 week of learning");
    expect(weeksOfLearningLabel(5)).toBe("5 weeks of learning");
    expect(weeksInARowLabel(0)).toBeNull();
    expect(weeksInARowLabel(1)).toBe("1 week in a row");
    expect(weeksInARowLabel(3)).toBe("3 weeks in a row");
    expect(heroesStreakLabel(0)).toBeNull();
    expect(heroesStreakLabel(1)).toBe("Learning streak: 1 week");
    expect(heroesStreakLabel(3)).toBe("Learning streak: 3 weeks");
  });
});

describe("Cyber Heroes", () => {
  const c = (k: keyof typeof STATES) => streakCopy(STATES[k], "heroes");

  it("invites a brand-new child, with no zero", () => {
    expect(c("brandNew")).toEqual({
      title: "Learning streak",
      badge: null,
      line: "Play your first mission and this week lights up!",
      sentence: "Learning streak. Play your first mission and this week lights up!",
    });
  });

  it("tells a child this week counts, without reading as lesson Week 1 being finished", () => {
    expect(c("firstWeekDone")).toEqual({
      title: "Learning streak: 1 week",
      badge: null,
      line: "You have played this week. Your streak is safe.",
      sentence: "Learning streak: 1 week. You have played this week. Your streak is safe.",
    });
  });

  it("counts every week of learning, holidays and all", () => {
    expect(c("fiveWithHoliday").sentence).toBe("Learning streak: 5 weeks. You have played this week. Your streak is safe.");
  });

  it("never says a week is done or to stop until next week (UAT 12-27)", () => {
    for (const s of Object.values(STATES)) {
      const text = Object.values(streakCopy(s, "heroes")).filter(Boolean).join(" ");
      expect(text).not.toMatch(/\bdone\b|next week|of learning/i);
      expect(text).not.toMatch(/^\d+ weeks? /);
    }
  });

  it("keeps the count after a missed week and says nothing about it", () => {
    expect(c("backNotDone")).toEqual({
      title: "Learning streak: 3 weeks",
      badge: null,
      line: "This week's mission is ready when you are.",
      sentence: "Learning streak: 3 weeks. This week's mission is ready when you are.",
    });
    expect(c("backDone").title).toBe("Learning streak: 4 weeks");
  });
});

describe("Cyber Explorers", () => {
  const c = (k: keyof typeof STATES) => streakCopy(STATES[k], "explorers");

  it("invites a brand-new agent", () => {
    expect(c("brandNew").sentence).toBe("Your learning weeks. Open your first case and this week lights up.");
  });

  it("says this week is done", () => {
    expect(c("fiveWithHoliday").sentence).toBe("5 weeks of learning. This week's case work is done. See you next week, Agent.");
  });

  it("welcomes a returning agent with no mention of a missed week", () => {
    expect(c("backNotDone").sentence).toBe("3 weeks of learning. Your next case is ready when you are, Agent.");
  });
});

describe("Cyber Ops", () => {
  const c = (k: keyof typeof STATES) => streakCopy(STATES[k], "ops");

  it("invites a brand-new operator", () => {
    expect(c("brandNew").sentence).toBe("Your learning weeks. Start a module and this week lights up.");
  });

  it("says this week is done", () => {
    expect(c("firstWeekDone").sentence).toBe("1 week of learning. This week is done. See you next week.");
  });

  it("welcomes a returning operator with no mention of a missed week", () => {
    expect(c("backNotDone").sentence).toBe("3 weeks of learning. Your next module is ready when you are.");
  });
});

describe("the children's courses", () => {
  it("never say in a row, and never learned", () => {
    for (const look of CHILD_LOOKS)
      for (const s of Object.values(STATES)) expect(Object.values(streakCopy(s, look)).join(" ")).not.toMatch(/in a row|learned/);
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
        expect(text.toLowerCase()).not.toMatch(/\b(days?|daily|today|lose|lost|losing|break|broke|broken|miss|missed|hurry|last chance|free)\b/);
        // Only Cyber Heroes names the streak (UAT 12-27); the others never say the word.
        if (look !== "heroes") expect(text.toLowerCase()).not.toMatch(/\bstreak\b/);
      });
    }
  }
});
