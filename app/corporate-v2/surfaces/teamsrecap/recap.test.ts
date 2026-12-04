import { describe, expect, it } from "vitest";
import { clockOf, recapPickables, secondsOf, speakerTurns } from "./Recap";

describe("teams recap helpers", () => {
  it("reads Teams' transcript times", () => {
    expect(secondsOf("0:12")).toBe(12);
    expect(secondsOf("13:40")).toBe(820);
    expect(secondsOf("1:02:05")).toBe(3725);
  });

  it("prints the player clock as Teams does", () => {
    expect(clockOf(0)).toBe("00:00");
    expect(clockOf(842)).toBe("14:02");
    expect(clockOf(3725)).toBe("1:02:05");
  });

  it("orders pickable sentences: each section's line, its bullets, then the tasks", () => {
    const list = recapPickables(
      [
        { id: "a", heading: "A", text: "a0", bullets: ["a1", "a2"] },
        { id: "b", heading: "B", bullets: ["b1"] },
        { id: "c", heading: "C", text: "c0" },
      ],
      [{ id: "t", text: "t0" }, { id: "u", text: "t1", owner: "Dev" }],
    );
    expect(list).toEqual(["a0", "a1", "a2", "b1", "c0", "t0", "t1"]);
  });

  it("draws each speaker's turns from one line to the next", () => {
    const turns = speakerTurns(
      [
        { id: "1", speaker: "Helen", at: "0:00", text: "" },
        { id: "2", speaker: "Sam", at: "0:30", text: "" },
        { id: "3", speaker: "Helen", at: "1:10", text: "" },
      ],
      100,
    );
    expect(turns.get("Helen")).toEqual([
      [0, 30],
      [70, 100],
    ]);
    expect(turns.get("Sam")).toEqual([[30, 70]]);
  });
});
