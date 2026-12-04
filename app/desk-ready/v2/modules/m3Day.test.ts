import { describe, expect, it } from "vitest";
import { addWorkdays, practiceDay, workdayName } from "../win11/outlook/cal";
import { harlowDays, harlowScript } from "../win11/teams/scripts";
import { clockOffsetFor } from "../win11/controller";
import { actionReason, dayRe, harlowActions } from "./m3Checks";

/* The practice day is always a working day, and every deadline in the
 * Harlow call is a working day named with its date. Friday, Saturday and
 * Sunday as "today". */

const FRI = new Date(2026, 11, 4, 11, 0).getTime(); // Friday 4 December 2026
const SAT = new Date(2026, 11, 5, 11, 0).getTime();
const SUN = new Date(2026, 11, 6, 20, 30).getTime();
const MON = new Date(2026, 11, 7).getTime();
const day = (t: number) => new Date(t).toDateString();

describe("the practice day", () => {
  it("is today on a weekday, and the Monday after on a Saturday or Sunday", () => {
    expect(day(practiceDay(FRI))).toBe(day(new Date(2026, 11, 4).getTime()));
    expect(day(practiceDay(SAT))).toBe(day(MON));
    expect(day(practiceDay(SUN))).toBe(day(MON));
  });

  it("counts working days over a weekend", () => {
    expect(day(addWorkdays(new Date(2026, 11, 4).getTime(), 1))).toBe(day(MON));
    expect(day(addWorkdays(MON, 4))).toBe(day(new Date(2026, 11, 11).getTime()));
    expect(workdayName(MON)).toBe("Monday 7 December");
  });

  it("on a Friday, tomorrow is Monday 7 December, named, and 'tomorrow' is not taken to mean it", () => {
    const d = harlowDays(FRI);
    expect(d.name.today).toBe("Friday 4 December");
    expect(d.name.tomorrow).toBe("Monday 7 December");
    expect(d.tomorrowIsNextDay).toBe(false);
    expect(d.name.sarahBy).toBe("Tuesday 8 December");
    expect(d.name.priyaBy).toBe("Thursday 10 December");
  });

  for (const [label, t] of [
    ["Saturday", SAT],
    ["Sunday", SUN],
  ] as const) {
    it(`on a ${label}, the call is on Monday 7 December and every deadline is a working day`, () => {
      const d = harlowDays(t);
      expect(d.name.today).toBe("Monday 7 December");
      expect(d.name.tomorrow).toBe("Tuesday 8 December");
      expect(d.tomorrowIsNextDay).toBe(true);
      for (const x of [d.tomorrow, d.sarahBy, d.priyaBy, d.dentist]) expect([0, 6]).not.toContain(new Date(x).getDay());
      // the lesson clock moves to the practice day: 13:46 on Monday
      const sim = new Date(t + clockOffsetFor("13:46", t));
      expect(day(sim.getTime())).toBe(day(MON));
      expect([sim.getHours(), sim.getMinutes()]).toEqual([13, 46]);
    });
  }

  it("steps with no lesson clock keep the real time", () => {
    expect(clockOffsetFor(undefined, SAT)).toBe(0);
  });

  it("the people in the call name each deadline with its date, never just 'tomorrow'", () => {
    for (const t of [FRI, SAT, SUN]) {
      const d = harlowDays(t);
      const said = harlowScript(d).parts.run.map((c) => c.text).join(" ");
      expect(said).toContain(`by ${d.name.sarahBy}`);
      expect(said).toContain(`by ${d.name.priyaBy}`);
      expect(said).toContain(`by ${d.name.tomorrow}`);
      expect(said).not.toMatch(/\btomorrow\b/i);
    }
  });

  it("an actions line is judged against the dated deadline, on a Friday", () => {
    const [sarah, , me] = harlowActions(harlowDays(FRI));
    expect(actionReason("Sarah: clear bay C by Tuesday 8 December", sarah)).toBeNull();
    expect(actionReason("Sarah: clear bay C by Tues", sarah)).toBeNull();
    expect(actionReason("Sarah: clear bay C by 8/12", sarah)).toBeNull();
    expect(actionReason("Sarah: clear bay C by Wednesday", sarah)).toMatch(/not the one agreed.*Tuesday 8 December/);
    expect(actionReason("Me: update the delivery rota by Monday", me)).toBeNull();
    expect(actionReason("Me: update the delivery rota by tomorrow", me)).toMatch(/Monday 7 December/);
  });

  it("on a Sunday, 'tomorrow' is fine for Jordan's own action: it is Tuesday, the next day", () => {
    const [, , me] = harlowActions(harlowDays(SUN));
    expect(actionReason("Me: update the delivery rota by tomorrow", me)).toBeNull();
    expect(dayRe(MON).test("by 7th December")).toBe(true);
  });
});
