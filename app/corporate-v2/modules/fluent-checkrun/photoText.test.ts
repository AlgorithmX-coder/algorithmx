import { describe, expect, it } from "vitest";
import { photoPlain, photoRuns } from "./photoText";
import { keysOf } from "./logic";
import type { CheckRunDoc } from "@/app/ai-cleared/engine/types";

describe("photo lines", () => {
  it("splits a line into text, the drawn seven and the smear", () => {
    expect(photoRuns("Unit {7} Brookside")).toEqual([
      { t: "text", v: "Unit " },
      { t: "7", v: "7" },
      { t: "text", v: " Brookside" },
    ]);
    expect(photoRuns("{smear}   Kit").map((r) => r.t)).toEqual(["smear", "text"]);
    expect(photoRuns("plain")).toEqual([{ t: "text", v: "plain" }]);
  });

  it("reads the seven as 7 and the smear as nothing", () => {
    expect(photoPlain("Tue 19   Unit {7} Brookside")).toBe("Tue 19 Unit 7 Brookside");
    expect(photoPlain("Fri 22   {smear}   Kit")).toBe("Fri 22 Kit");
    expect(photoPlain("{smear}")).toBe("");
  });

  it("makes every line of a photo pickable", () => {
    const d: CheckRunDoc = {
      id: "p",
      tab: "Photo",
      kind: "photo",
      title: "Photo",
      photo: { surface: "whiteboard", alt: "A board", lines: [{ key: "a", text: "A", label: "Line A" }, { key: "b", text: "B", label: "Line B", corner: true }] },
    };
    expect(keysOf(d)).toEqual(["a", "b"]);
  });
});
