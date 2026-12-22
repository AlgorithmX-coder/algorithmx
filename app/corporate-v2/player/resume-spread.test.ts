import { describe, expect, it } from "vitest";
import { resolveTrack } from "@/app/ai-cleared/engine/types";
import { getAwarenessModule } from "@/app/cyber-awareness/manifests";
import { getModule } from "@/app/ai-cleared/manifests";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { scoreProve } from "./prove";
import { drawProveRefs, letterLimit, spreadsAnswers, topLetterCount } from "./resume";

/* UAT 12-22 (Cyber Awareness Module 6): the right answer was C for the
 * first four Prove items, and the pass mark is 4, so always picking C
 * would have passed. The shuffle now spreads the right answers over the
 * letters on Cyber Awareness. */

const RUNS = 400;

/* the letter of the right answer in each drawn item */
const letters = (items: ReturnType<typeof drawProveRefs>["items"]) => items.map((q) => (q.kind === "choose" ? q.answer : -1));

describe("Cyber Awareness Prove: position alone never passes", () => {
  for (let n = 1; n <= 8; n++) {
    const m = getAwarenessModule(n)!;
    const { block } = resolveTrack(m, "general");

    it(`Module ${n}: no letter holds the right answer in more than its share, over ${RUNS} draws and retakes`, () => {
      expect(spreadsAnswers(m)).toBe(true);
      const limit = letterLimit(block.prove, m.passMark);
      expect(limit).toBeLessThan(m.passMark);
      let prev = drawProveRefs(m, block.prove);
      for (let r = 0; r < RUNS; r++) {
        const fresh = r % 2 ? drawProveRefs(m, block.prove, prev.refs) : drawProveRefs(m, block.prove);
        /* always picking the same letter scores at most the limit, and fails */
        for (let p = 0; p < 4; p++) {
          const { correct, passed } = scoreProve(fresh.items, fresh.items.map(() => String(p)), m.passMark);
          expect(correct).toBeLessThanOrEqual(limit);
          expect(passed).toBe(false);
        }
        /* the right answers still pass */
        expect(scoreProve(fresh.items, letters(fresh.items).map(String), m.passMark).passed).toBe(true);
        expect(topLetterCount(fresh.items, fresh.items.map(() => undefined))).toBeLessThanOrEqual(limit);
        prev = fresh;
      }
    });
  }

  it("Module 6: the tester's sheet (C, C, C, C) cannot come up, and the shuffle still moves every answer", () => {
    const m = getAwarenessModule(6)!;
    const { block } = resolveTrack(m, "general");
    const seen = block.prove.map(() => new Set<number>());
    for (let r = 0; r < RUNS; r++) {
      const { items } = drawProveRefs(m, block.prove);
      const at = letters(items);
      expect(at.slice(0, 4).every((a) => a === 2)).toBe(false);
      /* always C: never four right */
      expect(scoreProve(items, items.map(() => "2"), m.passMark).passed).toBe(false);
      /* the right answers still pass, a wrong pick on each still fails */
      expect(scoreProve(items, at.map(String), m.passMark).passed).toBe(true);
      expect(scoreProve(items, items.map((q, k) => String((at[k] + 1) % (q.kind === "choose" ? q.options.length : 1))), m.passMark).correct).toBe(0);
      items.forEach((q, k) => seen[k].add(at[k]));
    }
    /* every item's right answer still turns up on every letter */
    for (const [k, s] of seen.entries()) expect(s.size, `item ${k + 1}`).toBe(block.prove[k].kind === "choose" ? (block.prove[k] as { options: string[] }).options.length : 1);
  });
});

describe("AI Cleared and AI Fluent shuffle as before", () => {
  it("does not spread their answers", () => {
    for (let n = 1; n <= 7; n++) {
      const m = getModule(n);
      if (m) expect(spreadsAnswers(m)).toBe(false);
    }
    for (let n = 1; n <= 9; n++) {
      const m = getFluentModule(n);
      if (m) expect(spreadsAnswers(m)).toBe(false);
    }
  });
});
