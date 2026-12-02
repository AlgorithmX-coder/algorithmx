import { describe, expect, it } from "vitest";
import { composeLabel, firstPhase, legacySnapshot, packSnapshot, phaseOfState, readSnapshot, shapeOf } from "./opsResume";
import { KeepStore } from "./keep";

const full = { industry: true, drills: true, challenge: true };
const bare = { industry: false, drills: false, challenge: false };

describe("readSnapshot", () => {
  it("accepts a part-done module", () => {
    const s = readSnapshot({ v: 2, keep: { phase: "act", "act/stage": 1 } }, full);
    expect(s?.keep).toEqual({ phase: "act", "act/stage": 1 });
  });

  it("never offers the opening screen or the report", () => {
    expect(readSnapshot({ v: 2, keep: { phase: "intro" } }, full)).toBeNull();
    expect(readSnapshot({ v: 2, keep: { phase: "brief" } }, bare)).toBeNull();
    expect(readSnapshot({ v: 2, keep: { phase: "report" } }, full)).toBeNull();
  });

  it("allows the brief when the module opens on an industry intro", () => {
    expect(readSnapshot({ v: 2, keep: { phase: "brief" } }, full)).not.toBeNull();
  });

  it("rejects beats the module does not have", () => {
    expect(readSnapshot({ v: 2, keep: { phase: "drills" } }, bare)).toBeNull();
    expect(readSnapshot({ v: 2, keep: { phase: "challenge" } }, bare)).toBeNull();
    expect(readSnapshot({ v: 2, keep: { phase: "intro" } }, bare)).toBeNull();
  });

  it("rejects junk and other versions", () => {
    expect(readSnapshot(null, full)).toBeNull();
    expect(readSnapshot("act", full)).toBeNull();
    expect(readSnapshot([], full)).toBeNull();
    expect(readSnapshot({ v: 1, keep: { phase: "act" } }, full)).toBeNull();
    expect(readSnapshot({ v: 2, keep: [] }, full)).toBeNull();
    expect(readSnapshot({ v: 2, keep: { phase: "nowhere" } }, full)).toBeNull();
  });
});

describe("legacySnapshot", () => {
  it("turns an old beat-only row into a snapshot at the start of that beat", () => {
    expect(legacySnapshot("drills", " nightjar ")).toEqual({
      state: { v: 2, keep: { phase: "drills", callsign: "NIGHTJAR" } },
      label: "Drills",
    });
  });

  it("leaves the callsign out when there was none", () => {
    expect(legacySnapshot("lesson", null)?.state.keep).toEqual({ phase: "lesson" });
  });

  it("ignores beats the old save never resumed to", () => {
    expect(legacySnapshot("intro", "X")).toBeNull();
    expect(legacySnapshot("report", "X")).toBeNull();
    expect(legacySnapshot("bogus", "X")).toBeNull();
    expect(legacySnapshot(undefined, "X")).toBeNull();
  });
});

describe("shapes and phases", () => {
  it("reads a module's shape", () => {
    expect(shapeOf({ industry: {}, Consolidation: () => null })).toEqual({ industry: true, drills: true, challenge: false });
    expect(firstPhase(full)).toBe("intro");
    expect(firstPhase(bare)).toBe("brief");
  });

  it("finds the beat of a stored snapshot for the course home", () => {
    expect(phaseOfState({ v: 2, keep: { phase: "defend" } })).toBe("defend");
    expect(phaseOfState({ v: 2, keep: { phase: "report" } })).toBeNull();
    expect(phaseOfState({})).toBeNull();
  });
});

describe("composeLabel", () => {
  it("puts the outermost screen first", () => {
    expect(
      composeLabel([
        { scope: "drills/d1", text: "step 1 of 2" },
        { scope: "", text: "Drills" },
        { scope: "drills", text: "drill 2 of 4: Brightpost Media" },
      ]),
    ).toBe("Drills, drill 2 of 4: Brightpost Media, step 1 of 2");
  });

  it("skips empty words", () => {
    expect(composeLabel([{ scope: "", text: "Lesson" }, { scope: "lesson", text: "  " }])).toBe("Lesson");
  });
});

describe("KeepStore", () => {
  it("starts from a save and reports only real changes", () => {
    const store = new KeepStore({ phase: "act", "act/stage": 1 });
    let changes = 0;
    store.subscribe(() => changes++);
    expect(store.get("act/stage")).toBe(1);
    store.set("act/stage", 1);
    store.set("phase", "act");
    expect(changes).toBe(0);
    store.set("act/stage", 2);
    store.set("act/s2/pick", { a: "in" });
    store.set("act/s2/pick", { a: "in" });
    expect(changes).toBe(2);
    expect(store.snapshot()).toEqual({ phase: "act", "act/stage": 2, "act/s2/pick": { a: "in" } });
  });

  it("composes the label from the screens that are open", () => {
    const store = new KeepStore();
    store.addLabel("", "Capture");
    const id = store.addLabel("act", "stage 1 of 3: Scope");
    expect(store.label()).toBe("Capture, stage 1 of 3: Scope");
    store.dropLabel(id);
    store.addLabel("act", "stage 2 of 3: Recon");
    expect(store.label()).toBe("Capture, stage 2 of 3: Recon");
  });

  it("a snapshot is a copy", () => {
    const store = new KeepStore({ a: 1 });
    const snap = store.snapshot();
    snap.a = 2;
    expect(store.get("a")).toBe(1);
  });
});

describe("packSnapshot", () => {
  it("stores the kept values as text, so field order comes back exactly", () => {
    const keep = { phase: "act", "act/s0/resp": { status: 200, body: { email: "you@x.range", role: "user" } } };
    const stored = packSnapshot(keep);
    expect(typeof stored.k).toBe("string");
    const back = readSnapshot(JSON.parse(JSON.stringify(stored)), full);
    expect(JSON.stringify(back?.keep)).toBe(JSON.stringify(keep));
    expect(phaseOfState(stored)).toBe("act");
  });

  it("rejects text that is not a snapshot", () => {
    expect(readSnapshot({ v: 2, k: "not json" }, full)).toBeNull();
    expect(readSnapshot({ v: 2, k: "[1,2]" }, full)).toBeNull();
  });
});
