import { describe, expect, it } from "vitest";
import type { CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_104 } from "@/app/ai-fluent/manifests/module104";
import { followsOf, keysOf, pickTargets, reduceCheck, START_CHECK, stepDone, stepVerdict, summaryOf, type CheckAction, type CheckState } from "./logic";

const P = FLUENT_MODULE_104.tracks.general!.practises![0] as CheckRunPractise;
const go = (s: CheckState, ...as: CheckAction[]) => as.reduce((x, a) => reduceCheck(P, x, a), s);
const begun = () => go(START_CHECK, { t: "begin" });

describe("check run: one check at a time", () => {
  it("opens on the answer, then the first check", () => {
    expect(START_CHECK.at).toBe(-1);
    expect(begun().at).toBe(0);
    expect(go(begun(), { t: "begin" }).at).toBe(0);
  });

  it("does not move on until the check is done, then only on Continue", () => {
    const s = begun();
    expect(go(s, { t: "next" }).at).toBe(0);
    const found = go(s, { t: "pick", key: "C-1108" });
    expect(stepDone(P.steps[0], found)).toBe(true);
    expect(found.at).toBe(0);
    expect(go(found, { t: "next" }).at).toBe(1);
  });

  it("shows feedback only for the check on screen", () => {
    const s = go(begun(), { t: "pick", key: "C-1108" }, { t: "next" });
    expect(stepVerdict(P.steps[1], s)).toBeNull();
    /* a pick on the next check does not touch the last one */
    const t = go(s, { t: "pick", key: "C-1101" });
    expect(t.picks.count).toEqual(["C-1108"]);
  });

  it("marks a first-time find right, a later find partly, and three misses as missed", () => {
    expect(stepVerdict(P.steps[0], go(begun(), { t: "pick", key: "C-1108" }))!.tone).toBe("ok");
    const late = go(begun(), { t: "pick", key: "C-1101" }, { t: "pick", key: "C-1108" });
    expect(stepVerdict(P.steps[0], late)!.tone).toBe("warn");
    const wrong = go(begun(), { t: "pick", key: "C-1101" });
    expect(stepVerdict(P.steps[0], wrong)!.title).toBe("Not that one.");
    expect(stepDone(P.steps[0], wrong)).toBe(false);
    const missed = go(begun(), { t: "pick", key: "C-1101" }, { t: "pick", key: "C-1102" }, { t: "pick", key: "C-1103" });
    expect(stepDone(P.steps[0], missed)).toBe(true);
    expect(stepVerdict(P.steps[0], missed)!.tone).toBe("crit");
    /* no fourth try, and no counting the same line twice */
    expect(go(missed, { t: "pick", key: "C-1108" })).toEqual(missed);
    expect(go(begun(), { t: "pick", key: "C-1101" }, { t: "pick", key: "C-1101" }).picks.count).toEqual(["C-1101"]);
  });

  it("never gives the answer away: every line of the file can be picked", () => {
    for (const st of P.steps) if (st.pick) expect(pickTargets(P, st).length, st.id).toBeGreaterThan(5);
    expect(keysOf(P.docs.find((d) => d.id === "log")!)).toHaveLength(12);
  });

  it("takes one choice on a choice check, and sends the follow-up only once it is done", () => {
    let s = go(begun(), { t: "pick", key: "C-1108" }, { t: "next" }, { t: "pick", key: "end" }, { t: "next" }, { t: "pick", key: "notline" }, { t: "next" });
    expect(s.at).toBe(3);
    expect(followsOf(P, s)).toHaveLength(0);
    s = go(s, { t: "choose", i: 0 });
    expect(go(s, { t: "choose", i: 1 }).chose.ask).toBe(0);
    expect(stepVerdict(P.steps[3], s)!.tone).toBe("warn");
    expect(followsOf(P, s)).toHaveLength(1);
    const end = go(s, { t: "next" });
    expect(end.at).toBe(P.steps.length);
    const sum = summaryOf(P, end);
    expect(sum.map((c) => c.tone)).toEqual(["ok", "ok", "ok", "warn"]);
  });
});
