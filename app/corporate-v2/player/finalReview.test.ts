import { describe, expect, it } from "vitest";
import type { DataClass, ProveItem } from "@/app/ai-cleared/engine/types";
import { getModule } from "@/app/ai-cleared/manifests";
import { finalReview } from "./finalReview";

const names: Record<DataClass, string> = { P: "Public", I: "Internal", C: "Confidential", R: "Restricted" };
const t = (s: string) => s;

const items: ProveItem[] = [
  { kind: "choose", from: 3, stem: "Q from module 3", options: ["a", "b", "c"], answer: 1, why: "" },
  { kind: "classify", from: 1, stem: "Q from module 1", options: ["P", "I", "C", "R"], answer: "C", why: "" },
  { kind: "choose", stem: "Q from the final module", scenario: "A situation.", options: ["x", "y"], answer: 0, why: "" },
  { kind: "choose", from: 7, stem: "Q from module 7", options: ["m", "n"], answer: 1, why: "" },
  { kind: "choose", from: 3, stem: "Another from module 3", options: ["a", "b"], answer: 0, why: "" },
];

describe("final assessment review", () => {
  it("lists only the wrong or unanswered questions, with the right answer in words", () => {
    const r = finalReview(items, ["1", "P", "1", null, "0"], 5, names, t);
    expect(r.missed.map((m) => m.stem)).toEqual(["Q from module 1", "Q from the final module", "Q from module 7"]);
    expect(r.missed[0].answer).toBe("Confidential");
    expect(r.missed[1]).toMatchObject({ scenario: "A situation.", answer: "x" });
    expect(r.missed[2].answer).toBe("n");
  });

  it("names the module to go back to by its place in the running order, never its id", () => {
    const r = finalReview(items, ["1", "P", "1", null, "0"], 5, names, t);
    /* id 5 (Shadow AI) runs seventh, id 7 (Meetings) sixth */
    expect(r.missed[1].back).toMatchObject({ n: 5, place: 7, title: "Shadow AI and when to ask" });
    expect(r.missed[2].back).toMatchObject({ n: 7, place: 6, title: "Meetings, voices and fakes" });
    expect(r.modules.map((m) => m.place)).toEqual([1, 6, 7]);
  });

  it("lists each module once, in the running order", () => {
    const r = finalReview(items, ["0", "P", "1", "0", "1"], 5, names, t);
    expect(r.modules.map((m) => m.n)).toEqual([1, 3, 7, 5]);
  });

  it("is empty when every answer is right", () => {
    const r = finalReview(items, ["1", "C", "0", "1", "0"], 5, names, t);
    expect(r.missed).toEqual([]);
    expect(r.modules).toEqual([]);
  });

  it("every item in the real final bank points at a module in the course", () => {
    const m5 = getModule(5)!;
    const bank = m5.final!.bank;
    const wrong = bank.map(() => null);
    const r = finalReview(bank, wrong, 5, names, t);
    expect(r.missed).toHaveLength(bank.length);
    for (const q of r.missed) {
      expect(q.back.title).not.toBe("");
      expect(q.back.place).toBeGreaterThanOrEqual(1);
      expect(q.back.place).toBeLessThanOrEqual(7);
    }
  });
});
