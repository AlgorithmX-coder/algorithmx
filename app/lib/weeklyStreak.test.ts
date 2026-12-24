import { describe, it, expect } from "vitest";
import { ukDayKey, weeklyStreak, dayKeyToDate, dateToDayKey } from "./weeklyStreak";

/* 2026-12-24 is a Thursday; its week runs Monday 21 to Sunday 27 December.
 * British Summer Time 2026 starts Sunday 29 March (01:00 UTC) and ends
 * Sunday 25 October (01:00 UTC). */
const at = (iso: string) => new Date(iso);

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
    // 00:30 GMT on Sunday 29 March, before the change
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

describe("day keys and the DATE column", () => {
  it("round-trip", () => {
    expect(dateToDayKey(dayKeyToDate("2026-03-29"))).toBe("2026-03-29");
    expect(dayKeyToDate("2026-10-25").toISOString()).toBe("2026-10-25T00:00:00.000Z");
  });
});

describe("weeklyStreak", () => {
  it("is empty for a brand-new learner", () => {
    const s = weeklyStreak([], at("2026-12-24T10:00:00Z"));
    expect(s.days.map((d) => d.key)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"]);
    expect(s.days.map((d) => d.today)).toEqual([false, false, false, true, false, false, false]);
    expect(s.days.map((d) => d.future)).toEqual([false, false, false, false, true, true, true]);
    expect(s.daysThisWeek).toBe(0);
    expect(s.weeksInARow).toBe(0);
    expect(s.everActive).toBe(false);
    expect(s.welcomeBack).toBe(false);
  });

  it("counts 3 days this week and 2 weeks in a row", () => {
    const s = weeklyStreak(["2026-12-15", "2026-12-21", "2026-12-23", "2026-12-24"], at("2026-12-24T10:00:00Z"));
    expect(s.days.filter((d) => d.active).map((d) => d.index)).toEqual([0, 2, 3]);
    expect(s.daysThisWeek).toBe(3);
    expect(s.weeksInARow).toBe(2);
    expect(s.welcomeBack).toBe(false);
  });

  it("keeps last week's run on a Monday morning before anything is done", () => {
    const s = weeklyStreak(["2026-12-08", "2026-12-14", "2026-12-20"], at("2026-12-21T07:00:00Z"));
    expect(s.days[0].today).toBe(true);
    expect(s.daysThisWeek).toBe(0);
    expect(s.weeksInARow).toBe(2);
  });

  it("starts again after a gap week, and says the learner is back", () => {
    const s = weeklyStreak(["2026-11-30", "2026-12-07", "2026-12-24"], at("2026-12-24T10:00:00Z"));
    expect(s.weeksInARow).toBe(1);
    expect(s.daysThisWeek).toBe(1);
    expect(s.welcomeBack).toBe(true);
  });

  it("shows no run while a learner is away, without forgetting they learnt before", () => {
    const s = weeklyStreak(["2026-12-07", "2026-12-09"], at("2026-12-24T10:00:00Z"));
    expect(s.weeksInARow).toBe(0);
    expect(s.daysThisWeek).toBe(0);
    expect(s.everActive).toBe(true);
    expect(s.welcomeBack).toBe(false);
  });

  it("is not a welcome back for a learner's very first week", () => {
    expect(weeklyStreak(["2026-12-24"], at("2026-12-24T10:00:00Z")).welcomeBack).toBe(false);
  });

  it("is not a welcome back when last week was active", () => {
    expect(weeklyStreak(["2026-12-01", "2026-12-16", "2026-12-24"], at("2026-12-24T10:00:00Z")).welcomeBack).toBe(false);
  });

  it("puts learning after midnight in summer on the UK day", () => {
    // 23:30 UTC on Sunday 5 July is 00:30 on Monday 6 July in the UK
    const s = weeklyStreak([ukDayKey(at("2026-07-05T23:30:00Z"))], at("2026-07-06T09:00:00Z"));
    expect(s.days[0].active).toBe(true);
    expect(s.weeksInARow).toBe(1);
  });

  it("has seven days in the spring clock-change week and counts across it", () => {
    // now: 00:30 BST on Monday 30 March (still Sunday in UTC)
    const s = weeklyStreak(["2026-03-23", "2026-03-29", "2026-03-30"], at("2026-03-29T23:30:00Z"));
    expect(s.days[0].key).toBe("2026-03-30");
    expect(s.days[0].today).toBe(true);
    expect(s.weeksInARow).toBe(2);
    const sunday = weeklyStreak(["2026-03-23", "2026-03-29"], at("2026-03-29T12:00:00Z"));
    expect(sunday.days.map((d) => d.key)).toEqual(["2026-03-23", "2026-03-24", "2026-03-25", "2026-03-26", "2026-03-27", "2026-03-28", "2026-03-29"]);
    expect(sunday.days[6].today).toBe(true);
    expect(sunday.daysThisWeek).toBe(2);
  });

  it("has seven days in the autumn clock-change week and counts across it", () => {
    const sunday = weeklyStreak(["2026-10-19", "2026-10-25"], at("2026-10-25T23:30:00Z"));
    expect(sunday.days.map((d) => d.key)).toEqual(["2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-23", "2026-10-24", "2026-10-25"]);
    expect(sunday.days[6].today).toBe(true);
    expect(sunday.daysThisWeek).toBe(2);
    const monday = weeklyStreak(["2026-10-24", "2026-10-26"], at("2026-10-26T08:00:00Z"));
    expect(monday.weeksInARow).toBe(2);
  });

  it("counts across a new year", () => {
    const s = weeklyStreak(["2026-12-22", "2026-12-29", "2027-01-03", "2027-01-04"], at("2027-01-05T12:00:00Z"));
    expect(s.days[0].key).toBe("2027-01-04");
    expect(s.weeksInARow).toBe(3);
  });

  it("ignores repeats, days after today and anything that is not a day", () => {
    const s = weeklyStreak(["2026-12-24", "2026-12-24", "2026-12-26", "not a day", "2026-02-30", ""], at("2026-12-24T10:00:00Z"));
    expect(s.daysThisWeek).toBe(1);
    expect(s.days[5].active).toBe(false);
    expect(s.weeksInARow).toBe(1);
  });
});
