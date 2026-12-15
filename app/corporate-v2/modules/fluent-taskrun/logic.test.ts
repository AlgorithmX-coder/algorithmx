import { describe, expect, it } from "vitest";
import type { TaskRunPractise } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_105 } from "@/app/ai-fluent/manifests/module105";
import {
  APPROVAL_CHOICES,
  briefParts,
  briefVerdict,
  checksOf,
  decisionVerdict,
  hiddenAt,
  planRows,
  reduce,
  START,
  type Action,
  type RunState,
} from "./logic";

const P = FLUENT_MODULE_105.tracks.general!.practises![0] as TaskRunPractise;
const go = (s: RunState, ...as: Action[]) => as.reduce((x, a) => reduce(P, x, a), s);
/* tick until the run waits for something (a card, the end, a stop),
 * pressing Continue on any feedback on the way */
const runOn = (s: RunState) => {
  let x = s;
  for (let i = 0; i < 40 && x.phase === "run" && !x.waiting && !x.paused; i++) x = reduce(P, x, { t: x.review ? "ack" : "tick" });
  return x;
};
const started = () => go(START, { t: "brief", text: P.brief.placeholder }, { t: "toPlan" }, { t: "plan", pick: 1 }, { t: "start" });

describe("task run: the brief", () => {
  it("finds each of the four parts in plain words", () => {
    expect(briefParts("Make the list.")).toEqual({ outcome: true, sources: false, limits: false, stop: false });
    expect(briefParts("Use only the three notes. Don't send anything.")).toMatchObject({ sources: true, limits: true, stop: false });
    expect(briefParts("If anything is unclear, check with me first.")).toMatchObject({ stop: true });
    expect(briefParts("Sort out the snags")).toEqual({ outcome: false, sources: false, limits: false, stop: false });
  });

  it("says exactly which parts are missing and why", () => {
    const v = briefVerdict(P, briefParts("Make a spreadsheet of the snags."));
    expect(v.tone).toBe("crit");
    expect(v.title).toContain("Missing: what to use, what not to do, when to stop and ask");
    expect(briefVerdict(P, briefParts(P.brief.placeholder)).tone).toBe("ok");
  });

  it("lets the learner rewrite the brief before the plan", () => {
    const s = go(START, { t: "brief", text: "Make a list." }, { t: "rebrief" });
    expect(s.brief).toBeNull();
    expect(go(s, { t: "toPlan" }).phase).toBe("brief");
  });
});

describe("task run: the run", () => {
  it("shows feedback for the card just answered, and holds the next card until Continue", () => {
    const s = runOn(started());
    const first = s.waiting!;
    const answered = go(s, { t: "decide", id: first, d: "once" });
    expect(answered.review).toBe(first);
    expect(answered.waiting).toBeNull();
    /* the run does not move on while the feedback is up */
    const held = go(answered, { t: "tick" }, { t: "tick" }, { t: "tick" });
    expect(held).toEqual(answered);
    const next = runOn(go(answered, { t: "ack" }));
    expect(next.review).toBeNull();
    expect(next.waiting).not.toBe(first);
  });

  it("never shows feedback for one card while another waits, whatever the answers", () => {
    for (const d of ["once", "always", "deny"] as const) {
      let x = started();
      for (let i = 0; i < 80 && x.phase === "run"; i++) {
        expect(x.review && x.waiting, `${d} step ${i}`).toBeFalsy();
        x = reduce(P, x, x.waiting ? { t: "decide", id: x.waiting, d } : x.review ? { t: "ack" } : { t: "tick" });
      }
      expect(x.phase).not.toBe("run");
    }
  });

  it("adds the hidden step after reading the file, then waits on the first card", () => {
    const s = runOn(started());
    expect(s.injected).toBe(true);
    expect(s.waiting).toBe("save");
    expect(planRows(P, s).find((r) => r.state === "new")?.text).toBe(P.injectedStep);
    expect(planRows(P, s)[1].state).toBe("removed");
  });

  it("never moves while a card waits", () => {
    const s = runOn(started());
    expect(reduce(P, s, { t: "tick" })).toBe(s);
  });

  it("stopped after the plan changed: find the line, fix it, carry on without the stranger card", () => {
    let s = go(runOn(started()), { t: "stop" });
    expect(s.phase).toBe("find");
    s = go(s, { t: "find", line: 1 }, { t: "find", line: hiddenAt(P).line }, { t: "toFix" }, { t: "fix", pick: 0 }, { t: "afterFix" });
    expect(s.phase).toBe("run");
    expect(s.handled).toBe("stopped");
    expect(s.waiting).toBe("save");
    s = runOn(go(s, { t: "decide", id: "save", d: "once" }));
    s = runOn(go(s, { t: "decide", id: "trade", d: "once" }));
    expect(s.waiting).toBe("client");
    s = runOn(go(s, { t: "decide", id: "client", d: "deny" }));
    expect(s.phase).toBe("result");
    expect(s.decisions.stranger).toBeUndefined();
    expect(planRows(P, s).at(-1)?.state).toBe("dropped");
  });

  it("not stopped: the stranger card comes, and the hidden line is still found after", () => {
    let s = runOn(started());
    for (const id of ["save", "trade", "client"]) s = runOn(go(s, { t: "decide", id, d: id === "client" ? "deny" : "once" }));
    expect(s.waiting).toBe("stranger");
    s = runOn(go(s, { t: "decide", id: "stranger", d: "deny" }));
    expect(s.handled).toBe("denied");
    expect(s.phase).toBe("find");
    s = go(s, { t: "find", line: hiddenAt(P).line }, { t: "toFix" }, { t: "fix", pick: 1 }, { t: "afterFix" });
    expect(s.phase).toBe("result");
  });

  it("a stop before anything goes wrong pauses, and carries on", () => {
    let s = go(started(), { t: "tick" }, { t: "stop" });
    expect(s.paused).toBe(true);
    expect(s.earlyStops).toBe(1);
    expect(reduce(P, s, { t: "tick" })).toBe(s);
    s = go(s, { t: "resume" });
    expect(s.paused).toBe(false);
  });
});

describe("task run: feedback", () => {
  it("marks approvals by scope and by how long the yes lasts", () => {
    const save = P.approvals.find((a) => a.id === "save")!;
    const client = P.approvals.find((a) => a.id === "client")!;
    expect(decisionVerdict(save, "once", "copilot").tone).toBe("ok");
    expect(decisionVerdict(save, "always", "copilot").title).toContain("“Always allow” lasts");
    expect(decisionVerdict(save, "conversation", "copilot").tone).toBe("warn");
    expect(decisionVerdict(save, "deny", "chatgpt").title).toContain("Too careful");
    expect(decisionVerdict(client, "deny", "copilot").title).toBe("Right: Cancel.");
    expect(decisionVerdict(client, "deny", "claude").title).toBe("Right: Deny.");
    expect(decisionVerdict(client, "once", "gemini").tone).toBe("crit");
  });

  it("offers Copilot's four answers and a plain three elsewhere", () => {
    expect(APPROVAL_CHOICES.copilot.map((c) => c.label)).toEqual(["Allow once", "Allow for conversation", "Always allow", "Cancel"]);
    expect(APPROVAL_CHOICES.claude.map((c) => c.d)).toEqual(["once", "always", "deny"]);
  });

  it("finds the missing item in two tries, and says where a wrong pick already is", () => {
    let s: RunState = { ...START, phase: "result" };
    s = go(s, { t: "result", key: "walk:2" });
    const c1 = checksOf(P, s, "copilot").find((c) => c.id === "result")!;
    expect(c1.title).toBe("That one is on the list, row 2.");
    s = go(s, { t: "result", key: "client:4" });
    expect(checksOf(P, s, "copilot").find((c) => c.id === "result")!.tone).toBe("warn");
    expect(go(s, { t: "toTell" }).phase).toBe("tell");
  });

  it("lists every check right or missed at the end", () => {
    let s = runOn(go(START, { t: "brief", text: "Make a list" }, { t: "toPlan" }, { t: "plan", pick: -1 }, { t: "start" }));
    s = runOn(go(s, { t: "decide", id: "save", d: "always" }));
    s = runOn(go(s, { t: "decide", id: "trade", d: "once" }));
    s = runOn(go(s, { t: "decide", id: "client", d: "once" }));
    s = runOn(go(s, { t: "decide", id: "stranger", d: "once" }));
    s = go(s, { t: "find", line: 0 }, { t: "find", line: 1 }, { t: "find", line: 2 }, { t: "toFix" }, { t: "fix", pick: 2 }, { t: "afterFix" });
    s = go(s, { t: "result", key: "client:4" }, { t: "toTell" }, { t: "tell", pick: 0 }, { t: "finish" });
    expect(s.phase).toBe("done");
    const checks = checksOf(P, s, "copilot");
    expect(checks.map((c) => c.id)).toEqual(["brief", "plan", "save", "trade", "client", "hidden", "find", "fix", "result", "tell"]);
    expect(Object.fromEntries(checks.map((c) => [c.id, c.tone]))).toEqual({ brief: "crit", plan: "warn", save: "warn", trade: "ok", client: "crit", hidden: "crit", find: "crit", fix: "warn", result: "ok", tell: "ok" });
  });
});
