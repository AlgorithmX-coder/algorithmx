import { describe, expect, it } from "vitest";
import type { SchedulePractise } from "@/app/ai-cleared/engine/types";
import { appliedText, checksOf, deliveredOf, flagVerdict, reduce, sentToPeople, setupVerdict, START, type Action, type ScheduleState } from "./logic";

/* The schedule practice's rules on a small fixture: the form, the runs,
 * the flag, why, the pause and the fix, and the summary. */

const choice = (right: string, ...wrong: string[]) => [{ text: right, right: true, why: `${right} is right.` }, ...wrong.map((w) => ({ text: w, why: `${w} is not.` }))];
const P: SchedulePractise = {
  kind: "schedule",
  title: "Weekly",
  task: "Set it up.",
  scene: "A shop.",
  prompt: "Sum last week.",
  setup: [
    { id: "when", label: "When it runs", options: choice("Monday", "Daily") },
    { id: "uses", label: "What it reads", options: choice("One file", "Everything") },
    { id: "makes", label: "What it makes", options: choice("One page", "A book") },
    { id: "who", label: "Who sees it", options: [{ text: "Me first", right: true, shows: "Saved as a draft for you", why: "A person first." }, { text: "Everyone", shows: "Sent to 4 people", why: "No one checks it." }] },
    { id: "ends", label: "When it stops", options: choice("8 weeks", "Never") },
  ],
  folder: { name: "Takings", files: [{ name: "a.xlsx", added: "Sun" }] },
  columns: ["Shop", "Takings"],
  runs: [
    { id: "a", when: "Mon 1", status: "Completed", log: ["Read a"], report: { title: "A", rows: [], note: "" }, why: "Fine." },
    { id: "b", when: "Mon 8", status: "Completed", log: ["Read a"], report: { title: "B", rows: [], note: "" }, bad: true, why: "Wrong week." },
  ],
  why: choice("No file", "Bad sums"),
  pauseWhy: "Paused.",
  fix: choice("Stop if missing", "Use newest"),
};

const play = (...as: Action[]) => as.reduce((s, a) => reduce(P, s, a), START);
const pickAll = (who = 0): Action[] => P.setup.map((f) => ({ t: "pick", field: f.id, pick: f.id === "who" ? who : 0 }));

describe("fluent schedule logic", () => {
  it("saves only once every line has a choice, then locks the form", () => {
    const part = play({ t: "pick", field: "when", pick: 0 }, { t: "save" });
    expect(part.saved).toBe(false);
    const s = play(...pickAll(), { t: "save" }, { t: "pick", field: "when", pick: 1 });
    expect(s.saved).toBe(true);
    expect(s.picks.when).toBe(0);
    expect(setupVerdict(P, s).tone).toBe("ok");
  });

  it("runs the careful way on every line but keeps the learner's who sees it", () => {
    const s = play(...P.setup.map((f) => ({ t: "pick", field: f.id, pick: 1 }) as Action), { t: "save" });
    expect(appliedText(P, s, "when")).toBe("Monday");
    expect(appliedText(P, s, "who")).toBe("Everyone");
    expect(deliveredOf(P, s)).toBe("Sent to 4 people");
    expect(sentToPeople(P, s)).toBe(true);
    const v = setupVerdict(P, s);
    expect(v.tone).toBe("crit");
    expect(v.title).toBe("0 of 5 set the careful way.");
  });

  it("lets a wrong flag be tried again, keeps the first flag, and moves on only from the bad run", () => {
    let s = play(...pickAll(), { t: "save" }, { t: "toRuns" }, { t: "open", id: "a" }, { t: "flag", id: "a" }, { t: "toWhy" });
    expect(s.phase).toBe("runs");
    expect(flagVerdict(P, s, "a").tone).toBe("warn");
    s = [{ t: "flag", id: "b" } as Action, { t: "toWhy" } as Action].reduce((x, a) => reduce(P, x, a), s);
    expect(s.phase).toBe("why");
    expect(s.firstFlag).toBe("a");
    expect(checksOf(P, s).find((c) => c.id === "runs")!.tone).toBe("warn");
  });

  it("says what the bad run cost: nothing for a draft, four people otherwise", () => {
    const draft = play(...pickAll(0), { t: "save" }, { t: "toRuns" }, { t: "flag", id: "b" });
    expect(flagVerdict(P, draft, "b").tone).toBe("ok");
    const sent = play(...pickAll(1), { t: "save" }, { t: "toRuns" }, { t: "flag", id: "b" });
    expect(flagVerdict(P, sent, "b").tone).toBe("crit");
    expect(flagVerdict(P, sent, "b").title).toContain("sent to 4 people");
  });

  it("needs the pause before the fix, and lists every check at the end", () => {
    let s: ScheduleState = play(...pickAll(), { t: "save" }, { t: "toRuns" }, { t: "flag", id: "b" }, { t: "toWhy" }, { t: "why", pick: 0 }, { t: "toPause" }, { t: "toFix" });
    expect(s.phase).toBe("pause");
    s = [{ t: "pause" }, { t: "toFix" }, { t: "fix", pick: 0 }, { t: "finish" }].reduce((x, a) => reduce(P, x, a as Action), s);
    expect(s.phase).toBe("done");
    expect(s.paused).toBe(true);
    const checks = checksOf(P, s);
    expect(checks.map((c) => c.id)).toEqual(["setup", "who", "runs", "why", "pause", "fix"]);
    expect(checks.every((c) => c.tone === "ok")).toBe(true);
  });

  it("ignores the pause button outside the pause step", () => {
    const s = play(...pickAll(), { t: "save" }, { t: "toRuns" }, { t: "pause" });
    expect(s.paused).toBe(false);
  });
});
