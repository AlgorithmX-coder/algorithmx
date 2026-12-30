import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { recapShowsOn, stageRecap } from "./recap";

/* Stage 2 checks Kit's log against "the scope you just drafted", so the
 * agreed scope from stage 1 is shown again on every later stage. */

const ext = EXTENSIONS[1];

describe("the agreed scope recap (Module 1 extension)", () => {
  const groups = stageRecap(ext);
  const byTitle = Object.fromEntries(groups.map((g) => [g.title, g.items]));

  it("recaps stage 1 and shows on stages 2 to 4 only", () => {
    expect(ext.recap?.stage).toBe(0);
    expect([0, 1, 2, 3].map((i) => recapShowsOn(ext, i))).toEqual([false, true, true, true]);
  });

  it("lists what is in, out and still to ask, as the sort left them", () => {
    expect(byTitle["Put in the scope"]).toHaveLength(3);
    expect(byTitle["Leave out"]).toHaveLength(3);
    expect(byTitle["Ask Dan first"]).toHaveLength(2);
    expect(byTitle["Leave out"].join(" ")).toMatch(/tillstone/);
  });

  it("carries the window, the contact and only the right ground rules", () => {
    expect(byTitle["The time window"]).toEqual([expect.stringMatching(/18:00 to 22:00/)]);
    expect(byTitle["The emergency contact"]).toEqual([expect.stringMatching(/duty line/)]);
    const rules = byTitle["The ground rules"].join(" ");
    expect(rules).toMatch(/load testing/);
    expect(rules).not.toMatch(/No screenshots|Keep copies of member data/);
  });

  it("is empty for an extension with no recap", () => {
    expect(stageRecap({ ...ext, recap: undefined })).toEqual([]);
    expect(recapShowsOn({ ...ext, recap: undefined }, 1)).toBe(false);
  });
});

describe("a recap that would hand over one stage's answer", () => {
  it("is left off that stage and comes back on the next", () => {
    const e = { ...ext, recap: { title: "So far", stage: [0, 1], skip: [{ stage: 0, on: 2 }] } };
    expect(stageRecap(e, 1).some((g) => g.stage === 0)).toBe(true);
    expect(stageRecap(e, 2).map((g) => g.stage)).not.toContain(0);
    expect(stageRecap(e, 2).map((g) => g.stage)).toContain(1);
    expect(stageRecap(e, 3).some((g) => g.stage === 0)).toBe(true);
  });
});

describe("a log in the recap", () => {
  const withLog = (time: string) => ({
    ...ext,
    recap: { title: "So far", stage: 0 },
    stages: [
      {
        ...ext.stages[0],
        parts: [{ kind: "log" as const, id: "l", title: "The log", file: "f", window: "w", rules: ["R"], lines: [{ time, text: "flagged line", rule: "R", note: "n" }, { time, text: "fine line", note: "n" }], hints: ["first hint, long enough", "second hint, long enough"] as [string, string], solved: "s" }],
      },
      ...ext.stages.slice(1),
    ],
  });
  it("shows each flagged line with its clock time, so a later finding's time can be found", () => {
    expect(stageRecap(withLog("10:24:03"))).toEqual([{ title: "The log", items: ["10:24:03 flagged line (R)"], stage: 0 }]);
  });
  it("leaves out a bare line number, which means nothing once the log is gone", () => {
    expect(stageRecap(withLog("08"))).toEqual([{ title: "The log", items: ["flagged line (R)"], stage: 0 }]);
  });
});

describe("an order in the recap", () => {
  const withOrder = {
    ...ext,
    recap: { title: "So far", stage: 0 },
    stages: [
      {
        ...ext.stages[0],
        parts: [
          {
            kind: "order" as const,
            id: "o",
            title: "The jobs",
            prompt: "p",
            cards: [
              { text: "second job", step: 1, tag: "Next" },
              { text: "third job", step: 2, tag: "Last" },
              { text: "first job", step: 0, tag: "First" },
            ],
            hints: ["first hint, long enough", "second hint, long enough"] as [string, string],
            solved: "s",
          },
        ],
      },
      ...ext.stages.slice(1),
    ],
  };
  it("lists the cards in their right order, numbered, with the word for each place", () => {
    expect(stageRecap(withOrder)).toEqual([{ title: "The jobs", items: ["1. first job (First)", "2. second job (Next)", "3. third job (Last)"], stage: 0 }]);
  });
});
