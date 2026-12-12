import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, resolveTrack, type ModuleManifest } from "@/app/ai-cleared/engine/types";
import { getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { getModule } from "@/app/ai-cleared/manifests";
import { buildScreens, startOf, type V2Screen } from "./screens";
import { scoreProve } from "./prove";
import { drawProveRefs, itemPrint, parseSnapshot, proveToRestore, restoreProve, resumeIndex, screenFor, type CorpSnapshot, type ResumeFrom } from "./resume";
import { createSaveQueue } from "@/app/lib/saveQueue";
import { mergeScreenBodies, type ScreenBody } from "./progress";

const FIRM = { ...DEFAULT_FIRM, name: "Marlow Fenwick LLP", contactName: "Priya Nair", contactRole: "Head of IT and Security" };

function setup(m: ModuleManifest) {
  const { block } = resolveTrack(m, "general");
  const screens = buildScreens(m, practisesOf(block), m.final ? m.final.draw : block.prove.length, FIRM);
  return { block, screens };
}

/* A module whose Learn splits into parts and has more than one practice
 * screen, so every resume case has something to land on. */
const AW = getAwarenessModule(6)!;

describe("resume: the exact screen", () => {
  const { screens } = setup(AW);
  const at = (phase: V2Screen["phase"]) => screens.map((s, k) => [s, k] as const).filter(([s]) => s.phase === phase);

  it("lands on the saved Learn and Practise screen, not the start of the phase", () => {
    const learn = at("learn");
    const [lastLearn, lastLearnIdx] = learn[learn.length - 1];
    expect(resumeIndex(screens, { phase: "learn", legacy: lastLearn.legacy }, null)).toBe(screens.findIndex((s) => s.legacy === lastLearn.legacy));
    expect(lastLearnIdx).toBeGreaterThan(0);
    const practise = at("practise");
    const [p, pIdx] = practise[practise.length - 1];
    expect(resumeIndex(screens, { phase: "practise", legacy: p.legacy }, null)).toBe(pIdx);
  });

  it("keeps a split Learn part from the snapshot when it agrees with the row", () => {
    const split = screens.findIndex((s) => s.kind === "learn" && s.part === 1);
    expect(split).toBeGreaterThan(0);
    const s = screens[split];
    const snap: CorpSnapshot = { v: 1, at: split, phase: "learn", legacy: s.legacy };
    expect(resumeIndex(screens, { phase: "learn", legacy: s.legacy, snap }, null)).toBe(split);
    /* the row moved on since the snapshot: the row wins */
    const later = screens.find((x) => x.phase === "learn" && x.legacy > s.legacy)!;
    expect(resumeIndex(screens, { phase: "learn", legacy: later.legacy, snap }, null)).toBe(screens.indexOf(later));
  });

  it("clamps a screen outside the phase to the start of the phase", () => {
    expect(resumeIndex(screens, { phase: "practise", legacy: 999 }, null)).toBe(startOf(screens, "practise"));
    expect(resumeIndex(screens, { phase: "practise", legacy: 0 }, null)).toBe(startOf(screens, "practise"));
    expect(resumeIndex(screens, { phase: "learn", legacy: -3 }, null)).toBe(0);
    /* a stale snapshot pointing past the end is ignored */
    expect(resumeIndex(screens, { phase: "learn", legacy: 0, snap: { v: 1, at: 999, phase: "learn", legacy: 0 } }, null)).toBe(0);
  });

  it("lands on the practice a live-player screen number falls inside", () => {
    const m = getModule(5)!;
    const { block, screens: sc } = setup(m);
    const prs = practisesOf(block);
    const first = sc.find((s) => s.kind === "practise")!;
    if (prs.length) {
      /* a number inside the first practice's span, not its first screen */
      const inside = first.legacy + 1;
      const next = sc.find((s) => s.kind === "practise" && s.legacy > first.legacy) ?? sc.find((s) => s.phase === "prove")!;
      if (inside < next.legacy) expect(screenFor(sc, "practise", inside)).toBe(sc.indexOf(first));
    }
  });

  it("opens at the first screen when nothing is saved", () => {
    expect(resumeIndex(screens, undefined, null)).toBe(0);
  });
});

describe("resume: Prove", () => {
  const { block, screens } = setup(AW);
  const proveStart = startOf(screens, "prove");
  const result = screens.length - 1;

  it("restores the drawn items, their option order and the answers", () => {
    const d = drawProveRefs(AW, block.prove);
    const answers = d.items.map((q, k) => (k < 2 ? (q.kind === "classify" ? q.answer : String(q.answer)) : null));
    const back = restoreProve(AW, block.prove, { refs: d.refs, answers })!;
    expect(back).not.toBeNull();
    expect(back.items).toEqual(d.items);
    expect(scoreProve(back.items, back.answers, AW.passMark).correct).toBe(2);
    /* JSON round trip, as the database stores it */
    const again = restoreProve(AW, block.prove, JSON.parse(JSON.stringify({ refs: d.refs, answers })))!;
    expect(again.items).toEqual(d.items);
  });

  it("lands on the item they were on, never past the first unanswered one", () => {
    const n = block.prove.length;
    const answers: (string | null)[] = Array.from({ length: n }, (_, k) => (k < 2 ? "0" : null));
    const item2 = screens[proveStart + 2].legacy;
    expect(resumeIndex(screens, { phase: "prove", legacy: item2 }, answers)).toBe(proveStart + 2);
    /* the row says item 4 but only two answers were saved: item 3 */
    const item4 = screens[proveStart + 4].legacy;
    expect(resumeIndex(screens, { phase: "prove", legacy: item4 }, answers)).toBe(proveStart + 2);
    /* nothing restorable: the first item, never module screen 1 */
    expect(resumeIndex(screens, { phase: "prove", legacy: item4 }, null)).toBe(proveStart);
  });

  it("reopens a failed Prove on its result, or on the first item without the attempt", () => {
    const all = block.prove.map(() => "0");
    expect(screens[resumeIndex(screens, { phase: "done", legacy: screens[result].legacy }, all)].kind).toBe("result");
    expect(resumeIndex(screens, { phase: "done", legacy: screens[result].legacy }, null)).toBe(proveStart);
    const part = block.prove.map((_, k) => (k ? null : "0"));
    expect(resumeIndex(screens, { phase: "done" }, part)).toBe(proveStart);
    expect(proveStart).toBeGreaterThan(0);
  });

  it("refuses an attempt that no longer matches the module", () => {
    const d = drawProveRefs(AW, block.prove);
    const answers = d.items.map(() => null);
    expect(restoreProve(AW, block.prove, { refs: d.refs.slice(1), answers: answers.slice(1) })).toBeNull();
    expect(restoreProve(AW, block.prove, { refs: d.refs.map((r, k) => (k ? r : { ...r, h: "x" })), answers })).toBeNull();
    expect(restoreProve(AW, block.prove, { refs: d.refs.map((r, k) => (k ? r : { ...r, i: 999 })), answers })).toBeNull();
    expect(restoreProve(AW, block.prove, { refs: d.refs, answers: answers.map((_, k) => (k ? null : "nonsense")) })).toBeNull();
    expect(restoreProve(AW, block.prove, undefined)).toBeNull();
    const choose = d.refs.findIndex((r) => r.o);
    if (choose >= 0) expect(restoreProve(AW, block.prove, { refs: d.refs.map((r, k) => (k === choose ? { ...r, o: [0, 0, 1] } : r)), answers })).toBeNull();
  });

  it("restores a final assessment drawn from the shared bank", () => {
    const m = getModule(5)!;
    const { block: b } = resolveTrack(m, "general");
    const d = drawProveRefs(m, b.prove);
    expect(d.items).toHaveLength(m.final!.draw);
    expect(d.refs.some((r) => r.s === "b")).toBe(true);
    const back = restoreProve(m, b.prove, { refs: d.refs, answers: d.items.map(() => null) })!;
    expect(back.items).toEqual(d.items);
    expect(back.items.map(itemPrint)).toEqual(d.refs.map((r) => r.h));
  });

  it("takes a snapshot's attempt only where it belongs", () => {
    const prove = { refs: [], answers: [] };
    const snap = (phase: CorpSnapshot["phase"]): CorpSnapshot => ({ v: 1, at: 0, phase, legacy: 0, prove });
    const f = (phase: ResumeFrom["phase"], sp: CorpSnapshot["phase"]) => proveToRestore({ phase, snap: snap(sp) });
    expect(f("prove", "prove")).toBe(prove);
    expect(f("prove", "done")).toBeUndefined(); /* an old finished attempt, then Try again */
    expect(f("done", "prove")).toBe(prove);
    expect(f("done", "done")).toBe(prove);
    expect(f("learn", "prove")).toBeUndefined();
    expect(proveToRestore(undefined)).toBeUndefined();
  });

  it("reads back only a well-formed snapshot", () => {
    expect(parseSnapshot({ v: 1, at: 3, phase: "learn", legacy: 2 })).toEqual({ v: 1, at: 3, phase: "learn", legacy: 2, prove: undefined });
    expect(parseSnapshot({ v: 2, at: 3, phase: "learn", legacy: 2 })).toBeNull();
    expect(parseSnapshot({ v: 1, at: 3, phase: "nowhere", legacy: 2 })).toBeNull();
    expect(parseSnapshot("x")).toBeNull();
    expect(parseSnapshot({ v: 1, at: 1, phase: "prove", legacy: 9, prove: { refs: "x" } })!.prove).toBeUndefined();
  });
});

describe("saves", () => {
  const instant = () => Promise.resolve();

  it("retries a failed save and reports it only when every retry failed", async () => {
    const statuses: string[] = [];
    let calls = 0;
    const q = createSaveQueue<number>({ send: async () => ++calls >= 3, wait: instant, onStatus: (s) => statuses.push(s) });
    q.push(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).toBe(3);
    expect(statuses).toEqual([]);
    expect(q.pending()).toBe(false);
  });

  it("keeps the newest save after failing, and sends it on the next push", async () => {
    const sent: number[][] = [];
    let up = false;
    const q = createSaveQueue<number[]>({
      send: async (b) => {
        sent.push(b);
        return up;
      },
      merge: (a, b) => [...a, ...b],
      wait: instant,
    });
    q.push([1]);
    await new Promise((r) => setTimeout(r, 0));
    expect(q.status()).toBe("failing");
    expect(q.pending()).toBe(true);
    expect(sent).toHaveLength(3);
    up = true;
    q.push([2]);
    await new Promise((r) => setTimeout(r, 0));
    expect(sent[sent.length - 1]).toEqual([1, 2]);
    expect(q.status()).toBe("ok");
    expect(q.pending()).toBe(false);
  });

  it("sends what is waiting again on flush", async () => {
    let up = false;
    let calls = 0;
    const q = createSaveQueue<number>({
      send: async () => {
        calls++;
        return up;
      },
      wait: instant,
    });
    q.push(1);
    await new Promise((r) => setTimeout(r, 0));
    up = true;
    q.flush();
    await new Promise((r) => setTimeout(r, 0));
    expect(calls).toBe(4);
    expect(q.pending()).toBe(false);
  });

  it("treats a thrown send as a failure", async () => {
    const q = createSaveQueue<number>({
      send: async () => {
        throw new Error("offline");
      },
      wait: instant,
    });
    q.push(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(q.status()).toBe("failing");
  });

  it("never loses a pass when a later screen save replaces it", () => {
    const result: ScreenBody = { type: "screen", course: "ai-cleared", module: 3, phase: "done", screen: 20, proveScore: 7, proveTotal: 8, completed: true, bestVerdict: "warn" };
    const later: ScreenBody = { type: "screen", course: "ai-cleared", module: 3, phase: "learn", screen: 0, bestVerdict: "ok" };
    expect(mergeScreenBodies(result, later)).toEqual({ type: "screen", course: "ai-cleared", module: 3, phase: "learn", screen: 0, proveScore: 7, proveTotal: 8, completed: true, bestVerdict: "ok" });
    const retry: ScreenBody = { ...result, proveScore: 4, completed: false };
    expect(mergeScreenBodies(result, retry)).toMatchObject({ proveScore: 7, completed: true });
  });
});
