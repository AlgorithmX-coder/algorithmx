import { describe, expect, it } from "vitest";
import type { ModuleManifest } from "@/app/ai-cleared/engine/types";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";

/* On a phone the right option must not stand out by its length. Across every
 * library module, in the Check and Prove questions alike, the right option is
 * at most 15% longer than the longest wrong one. */

export const MAX_RIGHT_OVER_WRONG = 1.15;

type Question = { where: string; right: string[]; wrong: string[] };

function questionsOf(n: string, m: ModuleManifest): Question[] {
  const out: Question[] = [];
  for (const [track, block] of Object.entries(m.tracks ?? {})) {
    if (!block) continue;
    for (const p of block.practises ?? []) {
      if (!("steps" in p) || !Array.isArray(p.steps)) continue;
      p.steps.forEach((s, i) => {
        if (!("choose" in s) || !s.choose) return;
        out.push({
          where: `${n} ${track} check ${i + 1} (${s.id})`,
          right: s.choose.options.filter((o) => o.right).map((o) => o.text),
          wrong: s.choose.options.filter((o) => !o.right).map((o) => o.text),
        });
      });
    }
    (block.prove ?? []).forEach((q, i) => {
      if (q.kind !== "choose") return;
      out.push({
        where: `${n} ${track} prove ${i + 1}`,
        right: [q.options[q.answer]],
        wrong: q.options.filter((_, j) => j !== q.answer),
      });
    });
  }
  return out;
}

const ALL = Object.entries(LIBRARY_MANIFESTS).flatMap(([n, m]) => (m ? questionsOf(n, m) : []));

describe("option lengths across the library", () => {
  it("finds every built module and its questions", () => {
    expect(Object.keys(LIBRARY_MANIFESTS).length).toBeGreaterThanOrEqual(73);
    expect(ALL.length).toBeGreaterThan(400);
  });

  it("never makes the right option more than 15% longer than the longest wrong one", () => {
    const long = ALL.filter((q) => {
      const r = Math.max(...q.right.map((t) => t.length));
      const w = Math.max(...q.wrong.map((t) => t.length));
      return r > w * MAX_RIGHT_OVER_WRONG;
    }).map((q) => q.where);
    expect(long).toEqual([]);
  });

  it("puts the right option sometimes longest, sometimes in the middle and sometimes shortest", () => {
    const place = { longest: 0, middle: 0, shortest: 0 };
    for (const q of ALL) {
      const r = Math.max(...q.right.map((t) => t.length));
      const lens = q.wrong.map((t) => t.length);
      if (r >= Math.max(...lens)) place.longest++;
      else if (r <= Math.min(...lens)) place.shortest++;
      else place.middle++;
    }
    for (const k of Object.keys(place) as (keyof typeof place)[]) expect(place[k], k).toBeGreaterThan(ALL.length / 6);
  });
});
