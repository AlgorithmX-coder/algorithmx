import { describe, expect, it } from "vitest";
import { finalStop, firstStop, partStop, railGradient, railReach, ringArc, screenFor, shortLabel } from "./homeRoute";
import { PARTS } from "../../syllabus";

const partOf = (id: string) => PARTS.findIndex((p) => p.modules.some((m) => m.id === id));
const FIN = PARTS.length;

describe("course home route", () => {
  it("opens on the Part holding Carry on, or the final task", () => {
    expect(firstStop({ kind: "rebuilt", id: "m0" }, partOf, FIN)).toBe(0);
    expect(firstStop({ kind: "rebuilt", id: "m3" }, partOf, FIN)).toBe(1);
    expect(firstStop({ kind: "rebuilt", id: "m9" }, partOf, FIN)).toBe(3);
    expect(firstStop({ kind: "first", id: "m10", lesson: 0 }, partOf, FIN)).toBe(4);
    expect(firstStop({ kind: "first", id: "m13", lesson: 2 }, partOf, FIN)).toBe(5);
    expect(firstStop({ kind: "final" }, partOf, FIN)).toBe(6);
    expect(firstStop(null, partOf, FIN)).toBe(6);
  });

  it("says what each Part's stop shows", () => {
    expect(partStop(["done", "done", "done"], false)).toBe("done");
    expect(partStop(["done", "done", "started"], true)).toBe("now");
    expect(partStop(["done", "new"], false)).toBe("now");
    expect(partStop(["new", "new"], true)).toBe("now");
    expect(partStop(["new", "new"], false)).toBe("new");
    expect(partStop([], false)).toBe("new");
  });

  it("says what the final task's stop shows", () => {
    expect(finalStop(true, false)).toBe("done");
    expect(finalStop(true, true)).toBe("done");
    expect(finalStop(false, true)).toBe("now");
    expect(finalStop(false, false)).toBe("new");
  });

  it("finds the furthest stop reached", () => {
    expect(railReach(["new", "new", "new"])).toBe(-1);
    expect(railReach(["now", "new", "new"])).toBe(0);
    expect(railReach(["done", "now", "new", "now", "new"])).toBe(3);
    expect(railReach(["done", "done", "done"])).toBe(2);
  });

  it("colours the line as far as the learner has got", () => {
    const c = ["#a", "#b", "#c", "#d", "#e", "#f", "#g"];
    expect(railGradient(c, -1, "grey")).toBe("grey");
    expect(railGradient(c, 0, "grey")).toBe("grey");
    expect(railGradient(c, 1, "grey")).toBe("linear-gradient(90deg, #a 0%, #b 16.67%, grey 16.67%, grey 100%)");
    expect(railGradient(c, 6, "grey")).toBe("linear-gradient(90deg, #a 0%, #b 16.67%, #c 33.33%, #d 50%, #e 66.67%, #f 83.33%, #g 100%)");
  });

  it("draws the ring's arc", () => {
    expect(ringArc(0, 14, 42)).toBeNull();
    const a = ringArc(3, 14, 42)!;
    expect(a.circ).toBeCloseTo(263.89, 1);
    expect(a.dash).toBeCloseTo(56.55, 1);
    expect(ringArc(14, 14, 42)!.dash).toBeCloseTo(a.circ, 1);
    expect(ringArc(20, 14, 42)!.dash).toBeCloseTo(a.circ, 1);
  });

  it("shortens a module's place to its lesson", () => {
    expect(shortLabel("Lesson 3 of 5: Mute, camera and sharing your screen. Do it")).toBe("Lesson 3 of 5");
    expect(shortLabel("Lesson 2 of 5: Folders that make sense")).toBe("Lesson 2 of 5");
    expect(shortLabel("Wrap up")).toBe("Wrap up");
  });

  it("shows the app of the module Carry on opens", () => {
    expect(screenFor(0, "m0")).toBe("desktop");
    expect(screenFor(1, "m1")).toBe("mail");
    expect(screenFor(1, "m3")).toBe("teams");
    expect(screenFor(2, "m6")).toBe("excel");
    expect(screenFor(3, "m8")).toBe("word");
    expect(screenFor(3, "m9")).toBe("files");
    expect(screenFor(4, "m11")).toBe("office");
    expect(screenFor(5, "m13")).toBe("office");
    expect(screenFor(6, null)).toBe("office");
  });
});
