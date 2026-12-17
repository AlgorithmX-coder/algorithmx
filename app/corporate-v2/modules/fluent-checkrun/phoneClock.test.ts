import { describe, expect, it } from "vitest";
import { PHONE_CLOCK, phoneClock } from "./logic";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";
import { practisesOf, type CheckRunPractise, type ModuleManifest } from "@/app/ai-cleared/engine/types";

describe("the phone's clock", () => {
  it("shows the practice's own time, or the default", () => {
    expect(phoneClock({})).toBe(PHONE_CLOCK);
    expect(phoneClock({ clock: "13:54" })).toBe("13:54");
    expect(phoneClock({ clock: "08:12" })).toBe("08:12");
  });

  it("falls back to the default for a time that is not HH:MM", () => {
    for (const bad of ["1:54", "24:00", "13:60", "13.54", "", "noon"]) expect(phoneClock({ clock: bad }), bad).toBe(PHONE_CLOCK);
  });

  const checkRuns = Object.values(LIBRARY_MANIFESTS)
    .filter((m): m is ModuleManifest => !!m)
    .flatMap((m) => Object.values(m.tracks).flatMap((b) => (b ? practisesOf(b) : [])))
    .filter((p): p is CheckRunPractise => p.kind === "checkRun");
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));

  it("is a real HH:MM time wherever a module sets one", () => {
    for (const p of checkRuns.filter((x) => x.clock !== undefined)) expect(p.clock, p.title).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
  });

  /* A phone practice whose files say when they were made ("Spoken in the
   * parked van at 13:52") sets its clock to just after the latest of those
   * times, within the hour, so the status bar never contradicts the story. */
  it("agrees with the times in a phone story", () => {
    for (const p of checkRuns.filter((x) => x.device === "phone")) {
      const times = p.docs.flatMap((d) => (d.meta ?? "").match(/\b([01]\d|2[0-3]):[0-5]\d\b/g) ?? []);
      if (!times.length) continue;
      expect(p.clock, `${p.title}: set a clock`).toBeDefined();
      const gap = mins(p.clock!) - Math.max(...times.map(mins));
      expect(gap, p.title).toBeGreaterThanOrEqual(0);
      expect(gap, p.title).toBeLessThanOrEqual(60);
    }
  });
});
