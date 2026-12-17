import { describe, expect, it } from "vitest";
import type { BinsPractise } from "@/app/ai-cleared/engine/types";
import { binDot, binsNextLabel, binsScore, binVerdict } from "./binsLogic";

const P: BinsPractise = {
  kind: "bins",
  task: "Sort",
  bins: [
    { id: "quick", label: "Quick ask", hint: "" },
    { id: "files", label: "Give it files", hint: "" },
    { id: "job", label: "Hand over the job", hint: "" },
    { id: "not", label: "Not a job for AI", hint: "" },
  ],
  requests: [
    { id: "a", who: "Shop assistant", text: "", bin: "quick", why: "Why a." },
    { id: "b", who: "Office manager", text: "", bin: "files", trap: true, why: "Why b." },
    { id: "c", who: "Warehouse supervisor", text: "", bin: "not", trap: true, why: "Why c." },
  ],
};

describe("the sorting practice", () => {
  it("says exactly what was right", () => {
    expect(binVerdict(P, P.requests[0], "quick")).toEqual({ tone: "ok", title: "Right: Quick ask.", body: "Why a." });
  });

  it("names what a lookalike looked like and what it is", () => {
    expect(binVerdict(P, P.requests[1], "quick").title).toBe("It looks like “Quick ask”, but it is “Give it files”.");
    expect(binVerdict(P, P.requests[1], "quick").tone).toBe("warn");
  });

  it("marks a missed 'not a job for AI' as the serious one", () => {
    const v = binVerdict(P, P.requests[2], "job");
    expect(v.tone).toBe("crit");
    expect(v.title).toBe("It looks like “Hand over the job”, but it is “Not a job for AI”.");
  });

  it("counts sorted, right and the traps that caught the learner", () => {
    const s = binsScore(P, { a: "quick", b: "quick", c: "not" });
    expect(s).toMatchObject({ sorted: 3, right: 2, total: 3 });
    expect(s.trapsMissed.map((r) => r.id)).toEqual(["b"]);
    expect(binsScore(P, {}).sorted).toBe(0);
  });

  it("shows each dot's state and the last Next", () => {
    expect(binDot(P, { a: "quick", b: "job" }, 0)).toBe("ok");
    expect(binDot(P, { a: "quick", b: "job" }, 1)).toBe("no");
    expect(binDot(P, {}, 2)).toBe("todo");
    expect(binsNextLabel(1, 3, "Run one")).toBe("Next request");
    expect(binsNextLabel(2, 3, "Run one")).toBe("Run one");
  });
});
