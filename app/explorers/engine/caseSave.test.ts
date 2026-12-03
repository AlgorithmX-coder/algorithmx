import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  ScriptCursor,
  isOrder,
  ordersFor,
  randomOrder,
  dropLegacyMissionSave,
  dropLegacyScriptSave,
  isMissionSnap,
  isScriptSnap,
  legacyMissionSave,
  legacyScriptSave,
  missionLabel,
  testLabel,
  writeMissionCheckpoint,
  type ScriptSnap,
} from "./caseSave";

/* A tiny scripted case shaped like the Phone / Console / War Room players:
   lines (frames), a question that loops on a wrong answer, a Continue. */
type Saved = { snap: ScriptSnap; label: string };

function makePlayer(resume: ScriptSnap | null) {
  const saves: Saved[] = [];
  const voiced: string[] = []; // lines that actually "played" (voice + wait)
  const shown: string[] = []; // everything pushed to the chat log
  const cur = new ScriptCursor(resume, (snap, label) => saves.push({ snap, label }));
  let pendingAnswer: ((v: string) => void) | null = null;

  const speak = async (text: string) => {
    shown.push(text);
    if (cur.frame()) return;
    voiced.push(text);
  };
  const ask = (valid?: (v: string) => boolean) => {
    const r = cur.ask(valid);
    if (r.replay) return Promise.resolve(r.answer);
    return new Promise<string>((res) => {
      pendingAnswer = (v) => {
        pendingAnswer = null;
        cur.answered(v);
        res(v);
      };
    });
  };
  const opts = ["Block them", "Reply"];

  const run = async (from: number) => {
    for (let s = from; s < 2; s++) {
      cur.enter({ kind: "skill", index: s }, `Skill ${s + 1}: Title`, `Skill ${s + 1}`);
      await speak(`s${s} line A`);
      await speak(`s${s} line B`);
      cur.question();
      for (;;) {
        const picked = await ask((v) => opts.includes(v));
        shown.push(`you: ${picked}`);
        if (picked === "Reply") { await speak(`s${s} wrong`); continue; }
        await speak(`s${s} right`);
        break;
      }
      cur.at(`the end of Skill ${s + 1}`);
      await ask((v) => v === "go");
    }
    cur.enter({ kind: "boss" }, "the boss");
    await speak("boss intro");
  };

  const answer = async (v: string) => {
    await flush();
    if (!pendingAnswer) throw new Error("no question waiting");
    pendingAnswer(v);
    await flush();
  };
  return { cur, saves, voiced, shown, run, answer, waiting: () => pendingAnswer !== null };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("ScriptCursor", () => {
  it("saves every frame with plain-words labels", async () => {
    const p = makePlayer(null);
    void p.run(0);
    await flush();
    // waiting on Skill 1, question 1
    expect(p.waiting()).toBe(true);
    const last = p.saves.at(-1)!;
    expect(last.snap.stage).toEqual({ kind: "skill", index: 0 });
    expect(last.snap.beat).toBe(2);
    expect(last.label).toBe("Skill 1, question 1");
    await p.answer("Reply"); // wrong: WREN corrects, the question comes back
    await p.answer("Block them");
    expect(p.saves.at(-1)!.label).toBe("the end of Skill 1");
    expect(p.saves.at(-1)!.snap.answers).toEqual(["Reply", "Block them"]);
  });

  it("carries on at the exact frame, rebuilding earlier ones silently", async () => {
    // Play live up to the wrong-answer feedback of Skill 1, then leave.
    const a = makePlayer(null);
    void a.run(0);
    await a.answer("Reply");
    await flush();
    a.cur.stop();
    const left = a.saves.at(-1)!.snap; // waiting on the question again
    expect(left.answers).toEqual(["Reply"]);

    const b = makePlayer(left);
    void b.run(0);
    await flush();
    // Everything before is back on screen ...
    expect(b.shown).toEqual(["s0 line A", "s0 line B", "you: Reply", "s0 wrong"]);
    // ... and nothing was voiced again.
    expect(b.voiced).toEqual([]);
    expect(b.waiting()).toBe(true);
    // It plays on normally from here, and the answers keep accumulating.
    await b.answer("Block them");
    expect(b.voiced).toEqual(["s0 right"]);
    expect(b.saves.at(-1)!.snap.answers).toEqual(["Reply", "Block them"]);
  });

  it("replays a line that was cut off mid-sentence from its start", async () => {
    const snap: ScriptSnap = { v: 1, kind: "script", stage: { kind: "skill", index: 1 }, beat: 1, answers: [] };
    const p = makePlayer(snap);
    void p.run(1);
    await flush();
    expect(p.shown.slice(0, 2)).toEqual(["s1 line A", "s1 line B"]);
    expect(p.voiced).toEqual(["s1 line B"]); // line A rebuilt silently, line B plays
  });

  it("asks for real when a recorded answer no longer fits", async () => {
    const snap: ScriptSnap = { v: 1, kind: "script", stage: { kind: "skill", index: 0 }, beat: 4, answers: ["An option that was renamed"] };
    const p = makePlayer(snap);
    void p.run(0);
    await flush();
    expect(p.waiting()).toBe(true);
    expect(p.shown).toEqual(["s0 line A", "s0 line B"]);
  });

  it("never saves after the player has gone", async () => {
    const p = makePlayer(null);
    void p.run(0);
    await flush();
    const n = p.saves.length;
    p.cur.stop();
    p.cur.answered("Block them");
    p.cur.saveTest({ qi: 1, correct: 1, result: null }, "x");
    expect(p.saves.length).toBe(n);
  });

  it("only rebuilds the stage it was saved in", async () => {
    const snap: ScriptSnap = { v: 1, kind: "script", stage: { kind: "boss" }, beat: 0, answers: [] };
    const p = makePlayer(snap);
    void p.run(2); // the player starts straight at the boss
    await flush();
    expect(p.voiced).toEqual(["boss intro"]);
  });
});

describe("labels", () => {
  it("names the test screens", () => {
    expect(testLabel({ qi: 3, correct: 2, result: null }, 8)).toBe("the final test, question 4");
    expect(testLabel({ qi: 7, correct: 7, result: "pass" }, 8)).toBe("your final test score");
  });

  it("names Case 1-5 screens", () => {
    const cycles = [{ title: "Spot the fake" }, { title: "Check the sender" }, { title: "Lock it down" }];
    expect(missionLabel({ pos: { beat: "cycle", cycleIndex: 1, stage: "intel" }, mapGate: null }, cycles)).toBe("Skill 2: Check the sender, learning");
    expect(missionLabel({ pos: { beat: "cycle", cycleIndex: 1, stage: "fieldwork" }, mapGate: null }, cycles)).toBe("Skill 2: Check the sender, practice");
    expect(
      missionLabel({ pos: { beat: "cycle", cycleIndex: 1, stage: "checkpoint" }, mapGate: null, sub: { at: "cycle:1:checkpoint", quiz: { idx: 2, solved: false } } }, cycles),
    ).toBe("Skill 2, question 3");
    expect(missionLabel({ pos: { beat: "cycle", cycleIndex: 1, stage: "intel" }, mapGate: 0 }, cycles)).toBe("the mission map, after Skill 1");
    expect(missionLabel({ pos: { beat: "incident", incidentPhase: 1 }, mapGate: null }, cycles)).toBe("the boss");
    expect(missionLabel({ pos: { beat: "catch" }, mapGate: null, sub: { at: "catch", test: { phase: "test", idx: 4, answers: [], picked: null } } }, cycles)).toBe("the test, question 5");
    expect(missionLabel({ pos: { beat: "debrief" }, mapGate: null }, cycles)).toBe("the mission report");
  });

  it("ignores a sub-position saved for a different screen", () => {
    expect(
      missionLabel({ pos: { beat: "cycle", cycleIndex: 0, stage: "checkpoint" }, mapGate: null, sub: { at: "catch", test: { phase: "test", idx: 4, answers: [], picked: null } } }, null),
    ).toBe("Skill 1, question 1");
  });
});

describe("snapshot checks", () => {
  it("tells the two snapshot kinds apart", () => {
    const s: ScriptSnap = { v: 1, kind: "script", stage: { kind: "skill", index: 2 }, beat: 5, answers: ["go"] };
    expect(isScriptSnap(s)).toBe(true);
    expect(isMissionSnap(s)).toBe(false);
    expect(isScriptSnap({ ...s, answers: [1] })).toBe(false);
    expect(isScriptSnap({ ...s, stage: { kind: "skill" } })).toBe(false);
    expect(isMissionSnap({ v: 1, kind: "mission", pos: { beat: "catch" }, events: [], mapGate: null })).toBe(true);
    expect(isMissionSnap(null)).toBe(false);
  });
});

describe("browser saves from before the account save", () => {
  let m: Map<string, string>;
  beforeEach(() => {
    m = new Map();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => m.get(k) ?? null,
      setItem: (k: string, v: string) => void m.set(k, v),
      removeItem: (k: string) => void m.delete(k),
    };
  });
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  const skills = [{ n: 1, title: "One" }, { n: 2, title: "Two" }, { n: 3, title: "Three" }];

  it("moves a Phone/Console/War Room stage across once", () => {
    m.set("explorers:progress:explorers-m07", JSON.stringify({ kind: "skill", index: 2 }));
    const got = legacyScriptSave("explorers-m07", skills);
    expect(got?.label).toBe("Skill 3: Three");
    expect(got?.state).toEqual({ v: 1, kind: "script", stage: { kind: "skill", index: 2 }, beat: 0, answers: [] });
    dropLegacyScriptSave("explorers-m07");
    expect(legacyScriptSave("explorers-m07", skills)).toBeNull();
  });

  it("does not offer Skill 1 (that was a fresh start)", () => {
    m.set("explorers:progress:explorers-m07", JSON.stringify({ kind: "skill", index: 0 }));
    expect(legacyScriptSave("explorers-m07", skills)).toBeNull();
  });

  it("moves an old Case 1-5 checkpoint once, and keeps it for the map", () => {
    const key = "explorers:checkpoint:explorers-m03";
    m.set(key, JSON.stringify({ missionId: "explorers-m03", pos: { beat: "incident", incidentPhase: 1 }, events: [{ type: "INTEL_COMPLETED", sourceKey: "cycle-0" }] }));
    const got = legacyMissionSave("explorers-m03");
    expect(got?.label).toBe("the boss");
    expect(got?.state.events).toHaveLength(1);
    dropLegacyMissionSave("explorers-m03");
    expect(m.get(key)).toContain('"acct":1'); // still there for the map
    expect(legacyMissionSave("explorers-m03")).toBeNull();
  });

  it("never treats this version's own checkpoint (another child's, perhaps) as a save to move", () => {
    writeMissionCheckpoint("explorers-m02", { beat: "cycle", cycleIndex: 1, stage: "intel" }, []);
    expect(legacyMissionSave("explorers-m02")).toBeNull();
  });

  it("does not move a finished or unstarted case", () => {
    m.set("explorers:checkpoint:explorers-m01", JSON.stringify({ missionId: "explorers-m01", pos: { beat: "closed" }, events: [] }));
    m.set("explorers:checkpoint:explorers-m04", JSON.stringify({ missionId: "explorers-m04", pos: { beat: "transmission" }, events: [] }));
    expect(legacyMissionSave("explorers-m01")).toBeNull();
    expect(legacyMissionSave("explorers-m04")).toBeNull();
  });
});

describe("option orders", () => {
  it("a carried-on stage shows every shuffled set where it was", () => {
    const saves: ScriptSnap[] = [];
    const a = new ScriptCursor(null, (snap) => saves.push(snap));
    a.enter({ kind: "boss" }, "the boss");
    a.frame();
    const first = a.shuffle(3);
    a.ask();
    a.answered("x");
    const second = a.shuffle(4);
    a.ask();
    const left = saves.at(-1)!;
    expect(left.orders).toEqual([first, second]);

    const b = new ScriptCursor(left, () => {});
    b.enter({ kind: "boss" }, "the boss");
    b.frame();
    expect(b.shuffle(3)).toEqual(first);
    b.ask();
    expect(b.shuffle(4)).toEqual(second); // the question they were on
    expect(b.shuffle(5)).toHaveLength(5); // anything new is shuffled afresh
  });

  it("ignores a saved order that no longer fits the question", () => {
    const left: ScriptSnap = { v: 1, kind: "script", stage: { kind: "test" }, beat: 0, answers: [], orders: [[0, 0, 1]] };
    const c = new ScriptCursor(left, () => {});
    c.enter({ kind: "test" }, "the final test");
    expect([...c.shuffle(3)].sort()).toEqual([0, 1, 2]);
  });

  it("keeps saved test orders that fit and shuffles the rest", () => {
    expect(isOrder([2, 0, 1], 3)).toBe(true);
    expect(isOrder([2, 2, 1], 3)).toBe(false);
    const o = ordersFor([3, 4], [[2, 0, 1], [9]]);
    expect(o[0]).toEqual([2, 0, 1]);
    expect([...o[1]].sort()).toEqual([0, 1, 2, 3]);
    expect([...randomOrder(5)].sort()).toEqual([0, 1, 2, 3, 4]);
  });
});
