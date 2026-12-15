import { describe, expect, it } from "vitest";
import { WEEK_RUN as P } from "@/app/ai-fluent/manifests/module301";
import { progress, ready, reduceWeek, stageVerdict, START_WEEK, summaryOf, type WeekAction, type WeekState } from "./logic";

const run = (actions: WeekAction[], s: WeekState = START_WEEK) => actions.reduce((x, a) => reduceWeek(P, x, a), s);
const low = P.mails.filter((m) => m.ai === "read").map((m) => m.id);
const openLow: WeekAction[] = low.map((id) => ({ t: "open", id }));

describe("run-the-week practice", () => {
  it("only lets a stage be checked once its work is done", () => {
    let s = run([{ t: "begin" }]);
    expect(s.at).toBe(0);
    expect(ready(P, s, "sort")).toBe(false);
    expect(run([{ t: "submit" }], s).done).toEqual([]);
    s = run(openLow, s);
    expect(progress(P, s, "sort")).toEqual([12, 12]);
    expect(run([{ t: "submit" }], s).done).toEqual(["sort"]);
    /* next waits for the check */
    expect(run([{ t: "next" }], s).at).toBe(0);
  });

  it("moves only an opened email, and only during the sort", () => {
    let s = run([{ t: "begin" }, { t: "move", id: "e14", to: "now" }]);
    expect(s.moved).toEqual({});
    s = run([{ t: "open", id: "e14" }, { t: "move", id: "e14", to: "now" }], s);
    expect(s.moved).toEqual({ e14: "now" });
    /* moving it back to the AI's pile forgets the move */
    expect(run([{ t: "move", id: "e14", to: "read" }], s).moved).toEqual({});
    /* fixed once checked */
    s = run([...openLow, { t: "submit" }, { t: "open", id: "e15" }, { t: "move", id: "e15", to: "now" }], s);
    expect(s.moved).toEqual({ e14: "now" });
  });

  it("marks the sort: right, partly with extra moves, missed without the deadline", () => {
    const right = run([{ t: "begin" }, ...openLow, { t: "move", id: "e14", to: "now" }, { t: "submit" }]);
    expect(stageVerdict(P, right, "sort")!.tone).toBe("ok");
    const extra = run([{ t: "begin" }, ...openLow, { t: "move", id: "e14", to: "now" }, { t: "move", id: "e15", to: "week" }, { t: "submit" }]);
    expect(stageVerdict(P, extra, "sort")!.tone).toBe("warn");
    expect(stageVerdict(P, extra, "sort")!.body).toContain("1 email that was");
    const missed = run([{ t: "begin" }, ...openLow, { t: "submit" }]);
    expect(stageVerdict(P, missed, "sort")!.tone).toBe("crit");
  });

  it("marks the briefs and the drafts the same way", () => {
    const base = run([{ t: "begin" }, ...openLow, { t: "move", id: "e14", to: "now" }, { t: "submit" }, { t: "next" }]);
    const facts = P.meetings.flatMap((m) => m.facts);
    const markAll = (wrong: string[]): WeekAction[] => facts.map((f) => ({ t: "mark", id: f.id, ok: !wrong.includes(f.id) }));
    expect(stageVerdict(P, run([...markAll(["f7"]), { t: "submit" }], base), "brief")!.tone).toBe("ok");
    expect(stageVerdict(P, run([...markAll(["f7", "f1"]), { t: "submit" }], base), "brief")!.tone).toBe("warn");
    expect(stageVerdict(P, run([...markAll([]), { t: "submit" }], base), "brief")!.tone).toBe("crit");

    const atReply = run([...markAll(["f7"]), { t: "submit" }, { t: "next" }], base);
    const decide = (hold: string[]): WeekAction[] => P.drafts.map((d) => ({ t: "send", id: d.id, send: !hold.includes(d.id) }));
    const done = run([...decide(["d3"]), { t: "submit" }], atReply);
    expect(stageVerdict(P, done, "reply")!.tone).toBe("ok");
    expect(stageVerdict(P, run([...decide([]), { t: "submit" }], atReply), "reply")!.tone).toBe("crit");
    expect(summaryOf(P, done).map((c) => c.tone)).toEqual(["ok", "ok", "ok"]);
    expect(run([{ t: "next" }], done).at).toBe(3);
  });
});
