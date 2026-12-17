import { describe, expect, it } from "vitest";
import { MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";
import type { ProveItem } from "@/app/ai-cleared/engine/types";
import { drawProveRefs, restoreProve, unlike, type ProveRef } from "./resume";
import { isRight, scoreProve } from "./prove";

/* A retry after a failed Prove is never a replay of it (release test,
 * 16 December 2026: the same five questions came back in the same order,
 * straight after their answers were shown). */

const TRIES = 150;
const key = (r: ProveRef) => `${r.s}${r.i}`;

describe("unlike", () => {
  it("keeps a permutation that already differs, and turns one that does not", () => {
    expect(unlike([2, 0, 1], [0, 1, 2])).toEqual([2, 0, 1]);
    expect(unlike([0, 1, 2], [0, 1, 2])).toEqual([1, 2, 0]);
    expect(unlike([1, 0], [1, 0])).toEqual([0, 1]);
    expect(unlike([0], [0])).toEqual([0]);
    expect(unlike([0, 1, 2], undefined)).toEqual([0, 1, 2]);
  });
});

const CORE = MODULE_LIST.map((m) => getModule(m.n)!).filter((m) => !m.final);
const FINAL = getModule(5)!;

describe.each(CORE.map((m) => [m.title, m] as const))("%s: a retry", (_, m) => {
  for (const [track, block] of Object.entries(m.tracks)) {
    it(`${track}: the first attempt is drawn as before, in the authored order`, () => {
      const first = drawProveRefs(m, block!.prove);
      expect(first.refs.map((r) => r.i)).toEqual(block!.prove.map((_, i) => i));
    });

    it(`${track}: same questions, never the same order, and an item's options never in the same order`, () => {
      let prev = drawProveRefs(m, block!.prove);
      for (let n = 0; n < TRIES; n++) {
        const next = drawProveRefs(m, block!.prove, prev.refs);
        expect(next.refs.map(key).sort()).toEqual(prev.refs.map(key).sort());
        expect(next.refs.map(key)).not.toEqual(prev.refs.map(key));
        for (const r of next.refs) {
          const was = prev.refs.find((p) => key(p) === key(r))!;
          if (r.o && was.o) expect(r.o).not.toEqual(was.o);
        }
        /* each drawn item still marks right on its own answer */
        next.items.forEach((q) => expect(isRight(q, q.kind === "classify" ? q.answer : String(q.answer))).toBe(true));
        prev = next;
      }
    });
  }
});

describe("the final assessment: a retake", () => {
  for (const [track, block] of Object.entries(FINAL.tracks)) {
    it(`${track}: uses the spare questions, not the ones just seen, and still covers the modules it must`, () => {
      const f = FINAL.final!;
      for (let n = 0; n < TRIES; n++) {
        const first = drawProveRefs(FINAL, block!.prove);
        const retry = drawProveRefs(FINAL, block!.prove, first.refs);
        expect(retry.refs).toHaveLength(f.draw);
        const seen = new Set(first.refs.map(key));
        expect(retry.refs.filter((r) => seen.has(key(r)))).toEqual([]);
        expect(retry.refs.filter((r) => r.s === "t")).toHaveLength(f.fromTrack);
        const from = new Set(retry.items.map((q: ProveItem) => q.from).filter((x) => x !== undefined));
        for (const k of f.always ?? []) expect(from.has(k)).toBe(true);
      }
    });
  }
});

describe("what is saved and marked", () => {
  it("a retry's draw is saved and restored like any other, and marked the same way", () => {
    const m = CORE[0];
    const block = m.tracks.general!;
    const first = drawProveRefs(m, block.prove);
    const retry = drawProveRefs(m, block.prove, first.refs);
    const answers = retry.items.map((q) => (q.kind === "classify" ? q.answer : String(q.answer)));
    const back = restoreProve(m, block.prove, { refs: retry.refs, answers });
    expect(back?.items).toEqual(retry.items);
    expect(scoreProve(retry.items, answers, m.passMark)).toEqual({ correct: retry.items.length, passed: true });
  });

  it("an attempt saved before this change still restores, and a retry from it still differs", () => {
    const m = CORE[1];
    const block = m.tracks.general!;
    const old = drawProveRefs(m, block.prove);
    const back = restoreProve(m, block.prove, { refs: old.refs, answers: old.items.map(() => null) });
    expect(back?.refs).toEqual(old.refs);
    expect(drawProveRefs(m, block.prove, back!.refs).refs.map(key)).not.toEqual(old.refs.map(key));
  });
});
