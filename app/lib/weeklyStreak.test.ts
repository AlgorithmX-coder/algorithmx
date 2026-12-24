import { describe, it, expect } from "vitest";
import { ukDayKey, weeklyStreak, dayKeyToDate, dateToDayKey, shortDate } from "./weeklyStreak";

/* 2026-12-24 is a Thursday; its week runs Monday 21 to Sunday 27 December.
 * British Summer Time 2026 starts Sunday 29 March (01:00 UTC) and ends
 * Sunday 25 October (01:00 UTC). */
const at = (iso: string) => new Date(iso);
const NOW = at("2026-12-24T10:00:00Z");

describe("ukDayKey", () => {
  it("uses the UK day in winter (GMT = UTC)", () => {
    expect(ukDayKey(at("2026-01-15T23:30:00Z"))).toBe("2026-01-15");
    expect(ukDayKey(at("2026-01-16T00:10:00Z"))).toBe("2026-01-16");
  });

  it("uses the UK day in summer, an hour ahead of UTC", () => {
    expect(ukDayKey(at("2026-06-30T23:30:00Z"))).toBe("2026-07-01");
    expect(ukDayKey(at("2026-06-30T22:59:00Z"))).toBe("2026-06-30");
  });

  it("follows the spring clock change", () => {
    expect(ukDayKey(at("2026-03-29T00:30:00Z"))).toBe("2026-03-29");
    // 23:30 UTC on Sunday is 00:30 BST on Monday
    expect(ukDayKey(at("2026-03-29T23:30:00Z"))).toBe("2026-03-30");
  });

  it("follows the autumn clock change", () => {
    // 23:30 UTC on Saturday is 00:30 BST on Sunday 25 October
    expect(ukDayKey(at("2026-10-24T23:30:00Z"))).toBe("2026-10-25");
    // after the change, 23:30 UTC on Sunday is 23:30 GMT, still Sunday
    expect(ukDayKey(at("2026-10-25T23:30:00Z"))).toBe("2026-10-25");
    expect(ukDayKey(at("2026-10-26T00:30:00Z"))).toBe("2026-10-26");
  });
});

describe("day keys", () => {
  it("round-trip through the DATE column", () => {
    expect(dateToDayKey(dayKeyToDate("2026-03-29"))).toBe("2026-03-29");
    expect(dayKeyToDate("2026-10-25").toISOString()).toBe("2026-10-25T00:00:00.000Z");
  });

  it("read as short dates", () => {
    expect(shortDate("2026-12-07")).toBe("7 Dec");
    expect(shortDate("2027-01-04")).toBe("4 Jan");
  });
});

describe("weeklyStreak: the six weeks shown", () => {
  it("runs oldest first, ending with this week", () => {
    const s = weeklyStreak([], NOW);
    expect(s.weeks.map((w) => w.monday)).toEqual(["2026-11-16", "2026-11-23", "2026-11-30", "2026-12-07", "2026-12-14", "2026-12-21"]);
    expect(s.weeks.map((w) => w.thisWeek)).toEqual([false, false, false, false, false, true]);
  });

  it("lights a week for one active day, however many days there were", () => {
    const one = weeklyStreak(["2026-12-24"], NOW);
    const many = weeklyStreak(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24"], NOW);
    expect(one.weeks[5].active).toBe(true);
    expect(one).toEqual(many);
  });

  it("is all unlit for a brand-new learner", () => {
    const s = weeklyStreak([], NOW);
    expect(s.weeks.every((w) => !w.active)).toBe(true);
    expect(s).toMatchObject({ thisWeekDone: false, weeksOfLearning: 0, weeksInARow: 0 });
  });
});

describe("weeklyStreak: weeks of learning", () => {
  it("counts every lit week ever, holidays and all", () => {
    // five weeks, with a two-week holiday (w/c 30 Nov and 7 Dec) in the middle
    const s = weeklyStreak(["2026-11-04", "2026-11-17", "2026-11-25", "2026-12-15", "2026-12-23"], NOW);
    expect(s.weeksOfLearning).toBe(5);
    expect(s.weeks.map((w) => w.active)).toEqual([true, true, false, false, true, true]);
    expect(s.thisWeekDone).toBe(true);
  });

  it("never goes down while a learner is away", () => {
    const before = weeklyStreak(["2026-11-02", "2026-11-09", "2026-11-16"], at("2026-11-20T10:00:00Z"));
    const later = weeklyStreak(["2026-11-02", "2026-11-09", "2026-11-16"], NOW);
    expect(later.weeksOfLearning).toBe(before.weeksOfLearning);
    expect(later.weeksOfLearning).toBe(3);
  });

  it("counts one week once, across a year end", () => {
    // Monday 28 December 2026 to Sunday 3 January 2027 is one week
    expect(weeklyStreak(["2026-12-28", "2027-01-03"], at("2027-01-03T12:00:00Z")).weeksOfLearning).toBe(1);
  });
});

describe("weeklyStreak: weeks in a row", () => {
  it("counts this week and the weeks before it", () => {
    const s = weeklyStreak(["2026-12-02", "2026-12-08", "2026-12-16", "2026-12-24"], NOW);
    expect(s.weeksInARow).toBe(4);
  });

  it("keeps last week's run on a Monday morning before anything is done", () => {
    const s = weeklyStreak(["2026-12-08", "2026-12-14", "2026-12-20"], at("2026-12-21T07:00:00Z"));
    expect(s.thisWeekDone).toBe(false);
    expect(s.weeksInARow).toBe(2);
  });

  it("holds through this week until it ends", () => {
    const s = weeklyStreak(["2026-12-08", "2026-12-14"], at("2026-12-27T22:00:00Z")); // Sunday evening
    expect(s.weeksInARow).toBe(2);
  });

  it("shows no run after a missed week, until this week is lit", () => {
    const s = weeklyStreak(["2026-11-30", "2026-12-07"], NOW); // nothing w/c 14 Dec
    expect(s.weeksInARow).toBe(0);
    expect(s.weeksOfLearning).toBe(2);
  });

  it("starts again at 1 after a missed week", () => {
    const s = weeklyStreak(["2026-11-30", "2026-12-07", "2026-12-24"], NOW);
    expect(s.weeksInARow).toBe(1);
    expect(s.weeksOfLearning).toBe(3);
  });

  it("puts learning after midnight in summer on the UK day", () => {
    // 23:30 UTC on Sunday 5 July is 00:30 on Monday 6 July in the UK
    const s = weeklyStreak([ukDayKey(at("2026-07-05T23:30:00Z"))], at("2026-07-06T09:00:00Z"));
    expect(s.thisWeekDone).toBe(true);
    expect(s.weeksInARow).toBe(1);
  });

  it("counts across the spring clock-change week", () => {
    // now: 00:30 BST on Monday 30 March (still Sunday in UTC)
    const s = weeklyStreak(["2026-03-23", "2026-03-30"], at("2026-03-29T23:30:00Z"));
    expect(s.weeks[5].monday).toBe("2026-03-30");
    expect(s.weeksInARow).toBe(2);
    // Sunday 29 March is still in the week of Monday 23 March
    const sunday = weeklyStreak(["2026-03-29"], at("2026-03-29T12:00:00Z"));
    expect(sunday.weeks[5].monday).toBe("2026-03-23");
    expect(sunday.thisWeekDone).toBe(true);
  });

  it("counts across the autumn clock-change week", () => {
    const sunday = weeklyStreak(["2026-10-19", "2026-10-25"], at("2026-10-25T23:30:00Z"));
    expect(sunday.weeks[5].monday).toBe("2026-10-19");
    expect(sunday.weeksOfLearning).toBe(1);
    const monday = weeklyStreak(["2026-10-24", "2026-10-26"], at("2026-10-26T08:00:00Z"));
    expect(monday.weeksInARow).toBe(2);
  });

  it("counts across a new year", () => {
    const s = weeklyStreak(["2026-12-22", "2026-12-29", "2027-01-03", "2027-01-04"], at("2027-01-05T12:00:00Z"));
    expect(s.weeks[5].monday).toBe("2027-01-04");
    expect(s.weeksInARow).toBe(3);
  });
});

it("ignores repeats, days after today and anything that is not a day", () => {
  const s = weeklyStreak(["2026-12-24", "2026-12-24", "2026-12-29", "not a day", "2026-02-30", ""], NOW);
  expect(s.weeksOfLearning).toBe(1);
  expect(s.weeksInARow).toBe(1);
});

describe("weeklyStreak: earned weeks (the children's display)", () => {
  it("is empty for a brand-new learner", () => {
    expect(weeklyStreak([], NOW).earned).toEqual([]);
  });

  it("never includes this week: that is the This week marker", () => {
    expect(weeklyStreak(["2026-12-22"], NOW).earned).toEqual([]);
    expect(weeklyStreak(["2026-12-15", "2026-12-22"], NOW).earned).toEqual(["2026-12-14"]);
  });

  it("lists only lit weeks, oldest first, with no gap for a holiday", () => {
    // lit: w/c 2 Nov, 16 Nov, 23 Nov, then a two-week holiday, then 14 Dec
    const s = weeklyStreak(["2026-11-04", "2026-11-17", "2026-11-25", "2026-12-15"], NOW);
    expect(s.earned).toEqual(["2026-11-02", "2026-11-16", "2026-11-23", "2026-12-14"]);
  });

  it("keeps the six most recent when there are more", () => {
    const days = ["2026-09-01", "2026-09-08", "2026-09-15", "2026-10-06", "2026-10-13", "2026-11-03", "2026-11-10", "2026-12-01"];
    const s = weeklyStreak(days, NOW);
    expect(s.earned).toEqual(["2026-09-14", "2026-10-05", "2026-10-12", "2026-11-02", "2026-11-09", "2026-11-30"]);
    expect(s.weeksOfLearning).toBe(8);
  });

  it("counts one week once however many days were in it", () => {
    expect(weeklyStreak(["2026-12-14", "2026-12-16", "2026-12-20"], NOW).earned).toEqual(["2026-12-14"]);
  });
});
