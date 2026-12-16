import { describe, expect, it } from "vitest";
import type { FileDeskPractise } from "@/app/ai-cleared/engine/types";
import { askVerdict, deskDot, deskNextLabel, deskScore, deskSet, deskVerdict, pileLabel, rightSet } from "./deskLogic";

/* The file desk's pure parts: the verdict on a pile, the score, the set
 * the learner is sending, and the first-line choice. */

const P: FileDeskPractise = {
  kind: "fileDesk",
  title: "T",
  task: "t",
  scene: "s",
  piles: [
    { id: "send", label: "Send it", hint: "" },
    { id: "fix", label: "Fix it first", hint: "" },
    { id: "leave", label: "Leave it out", hint: "" },
  ],
  files: [
    { id: "a", name: "a.pdf", kind: "pdf", meta: "", preview: [], pile: "send", why: "A goes." },
    { id: "b", name: "b.pdf", kind: "pdf", meta: "", preview: [], pile: "leave", trap: true, why: "B is old." },
    { id: "c", name: "c.pdf", kind: "scan", meta: "", preview: [], pile: "fix", sideways: true, why: "C is turned." },
  ],
  ask: { stem: "?", options: [{ text: "x", why: "no" }, { text: "y", right: true, why: "yes" }] },
};

describe("file desk logic", () => {
  it("names a pile by its label", () => {
    expect(pileLabel(P, "fix")).toBe("Fix it first");
    expect(pileLabel(P, "nope")).toBe("nope");
  });

  it("marks a right pile ok, a missed file warn, and sending one that must stay out crit", () => {
    expect(deskVerdict(P, P.files[0], "send")).toEqual({ tone: "ok", title: "Right: Send it.", body: "A goes." });
    expect(deskVerdict(P, P.files[2], "send").tone).toBe("warn");
    expect(deskVerdict(P, P.files[2], "send").title).toBe("Not “Send it”. This one is “Fix it first”.");
    const trap = deskVerdict(P, P.files[1], "send");
    expect(trap.tone).toBe("crit");
    expect(trap.title).toBe("It looks like “Send it”, but it is “Leave it out”.");
    expect(deskVerdict(P, P.files[0], "leave").tone).toBe("warn");
  });

  it("scores the desk and names the lookalikes that caught the learner", () => {
    expect(deskScore(P, {})).toEqual({ sorted: 0, right: 0, total: 3, trapsMissed: [] });
    const s = deskScore(P, { a: "send", b: "send", c: "fix" });
    expect(s.sorted).toBe(3);
    expect(s.right).toBe(2);
    expect(s.trapsMissed.map((f) => f.id)).toEqual(["b"]);
  });

  it("knows the set being sent and the right set", () => {
    expect(deskSet(P, { a: "send", b: "leave", c: "fix" }).map((f) => f.id)).toEqual(["a", "c"]);
    expect(deskSet(P, { a: "leave" })).toEqual([]);
    expect(rightSet(P).map((f) => f.id)).toEqual(["a", "c"]);
  });

  it("draws one dot per file", () => {
    const picks = { a: "send", b: "send" };
    expect([0, 1, 2].map((i) => deskDot(P, picks, i))).toEqual(["ok", "no", "todo"]);
  });

  it("labels Next for the files, then the first line, then the end", () => {
    expect(deskNextLabel(0, 3, "Send it")).toBe("Next file");
    expect(deskNextLabel(2, 3, "Send it")).toBe("Choose the first line");
    expect(deskNextLabel(3, 3, "Send it")).toBe("Send it");
  });

  it("marks the first line", () => {
    expect(askVerdict(P, 1)).toEqual({ tone: "ok", title: "Right.", body: "yes" });
    expect(askVerdict(P, 0)?.tone).toBe("warn");
    expect(askVerdict(P, 5)).toBeNull();
  });
});
