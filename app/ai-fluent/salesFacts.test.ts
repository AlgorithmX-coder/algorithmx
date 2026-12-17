import { describe, expect, it } from "vitest";
import { CORE_MODULES, FINISH_MODULE, LIBRARY, MIN_CHOSEN_PASSED, editionTwoComplete } from "./library/catalogue";
import { FLUENT_SALES, FluentLeastLength, fluentCoreWord, fluentLeastLength, fluentModuleCount, fluentModuleRange, fluentPickWord, hoursAndMinutes } from "./salesFacts";

/* AI Fluent's sales numbers come from the catalogue, never typed. */

describe("AI Fluent sales facts", () => {
  it("counts every open module, the core, the pick and the choosable", () => {
    expect(fluentModuleCount).toBe(LIBRARY.filter((m) => m.available).length);
    expect(FLUENT_SALES.core).toEqual(CORE_MODULES);
    expect(FLUENT_SALES.pick).toBe(MIN_CHOSEN_PASSED);
    expect(FLUENT_SALES.core.length + 1 + FLUENT_SALES.choosable).toBe(fluentModuleCount);
    expect(fluentCoreWord).toBe("five");
    expect(fluentPickWord).toBe("four");
  });

  it("the least length is a real finishing route: core, finish and the shortest four picks, which the completion rule accepts", () => {
    const picks = LIBRARY.filter((m) => m.available && m.group !== "core" && m.group !== "finish").sort((a, b) => a.minutes - b.minutes).slice(0, MIN_CHOSEN_PASSED);
    const route = [...CORE_MODULES, ...picks.map((m) => m.n), FINISH_MODULE];
    expect(editionTwoComplete(route)).toBe(true);
    expect(route.reduce((a, n) => a + LIBRARY.find((m) => m.n === n)!.minutes, 0)).toBe(FLUENT_SALES.leastMinutes);
    /* and nothing shorter finishes */
    expect(editionTwoComplete(route.slice(0, -2).concat(FINISH_MODULE))).toBe(false);
  });

  it("words the length as at least that", () => {
    expect(fluentLeastLength).toBe(`at least ${hoursAndMinutes(FLUENT_SALES.leastMinutes)}`);
    expect(FluentLeastLength.startsWith("At least ")).toBe(true);
    expect(hoursAndMinutes(195)).toBe("3 hours 15 minutes");
    expect(hoursAndMinutes(180)).toBe("3 hours");
    expect(hoursAndMinutes(60)).toBe("1 hour");
    expect(hoursAndMinutes(45)).toBe("45 minutes");
  });

  it("gives the module range from the shortest to the longest", () => {
    const mins = LIBRARY.filter((m) => m.available).map((m) => m.minutes);
    expect(fluentModuleRange).toBe(`${Math.min(...mins)} to ${Math.max(...mins)}`);
  });
});
