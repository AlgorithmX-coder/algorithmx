import { describe, expect, it } from "vitest";
import { drawFinal } from "@/app/corporate-v2/player/prove";
import { FLUENT_MODULE_LIST } from "@/app/ai-fluent/manifests";
import { AWARENESS_MODULE_LIST } from "@/app/cyber-awareness/manifests";
import { COURSES } from "../engine/courses";
import { MODULE_LIST, getModule, placeOf } from "./index";
import { MODULE_1 } from "./module1";
import { MODULE_2 } from "./module2";
import { MODULE_3 } from "./module3";
import { MODULE_4 } from "./module4";
import { MODULE_5 } from "./module5";
import { MODULE_6 } from "./module6";
import { MODULE_7 } from "./module7";

/* AI Cleared runs 1, 2, 3, 4, 6, 7, 5: the final assessment (Module 5,
 * Shadow AI and when to ask) comes last. Ids never change; the learner
 * reads the place. */

describe("AI Cleared's running order", () => {
  it("runs the final assessment last, keeping every id", () => {
    expect(MODULE_LIST.map((m) => m.n)).toEqual([1, 2, 3, 4, 6, 7, 5]);
    expect(getModule(5)!.final).toBeDefined();
    expect(COURSES["ai-cleared"].finalModule).toBe(5);
    expect(MODULE_LIST[MODULE_LIST.length - 1].n).toBe(COURSES["ai-cleared"].finalModule);
  });

  it("numbers each module by its place, from the one list", () => {
    expect([1, 2, 3, 4, 6, 7, 5].map((n) => placeOf(n))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const s of MODULE_LIST) {
      const m = getModule(s.n)!;
      expect(m.n).toBe(s.n);
      expect(m.place).toBe(placeOf(s.n));
      const intro = m.learn[0];
      expect(intro.kind).toBe("intro");
      if (intro.kind === "intro") expect(intro.eyebrow).toBe(`Module ${placeOf(s.n)} of ${MODULE_LIST.length} · about ${s.minutes} minutes`);
    }
    const shadow = getModule(5)!.learn[0];
    expect(shadow.kind === "intro" && shadow.eyebrow.startsWith("Module 7 of 7")).toBe(true);
  });

  it("hands back the same manifest every time", () => {
    expect(getModule(6)).toBe(getModule(6));
  });

  it("leaves no module number written by hand in an intro", () => {
    for (const m of [MODULE_1, MODULE_2, MODULE_3, MODULE_4, MODULE_5, MODULE_6, MODULE_7]) expect(JSON.stringify(m.learn[0])).not.toMatch(/Module [0-9]/);
  });

  it("keeps id and place the same in AI Fluent and Cyber Awareness, so their screens read as before", () => {
    for (const list of [FLUENT_MODULE_LIST, AWARENESS_MODULE_LIST]) list.forEach((m, i) => expect(m.n).toBe(i + 1));
  });
});

describe("the final assessment covers the new modules", () => {
  const bank = MODULE_5.final!.bank;
  const track = MODULE_5.tracks.general!.prove;

  it("has at least four items each on acting tools and on meetings and fakes", () => {
    expect(bank.filter((q) => q.from === 6).length).toBeGreaterThanOrEqual(4);
    expect(bank.filter((q) => q.from === 7).length).toBeGreaterThanOrEqual(4);
    expect(MODULE_5.final!.always).toEqual([6, 7]);
  });

  it("includes both in every draw", () => {
    for (let k = 0; k < 400; k++) {
      const drawn = drawFinal(MODULE_5, track);
      expect(drawn).toHaveLength(MODULE_5.final!.draw);
      expect(drawn.some((q) => q.from === 6)).toBe(true);
      expect(drawn.some((q) => q.from === 7)).toBe(true);
    }
  });
});
