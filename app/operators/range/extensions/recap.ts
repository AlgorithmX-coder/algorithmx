/* The agreed result of an earlier stage, shown again on the stages after it
 * (ExtensionDef.recap). Module 1's extension uses it for the scope: stage 1
 * drafts it, and stages 2 to 4 are checked against it, so the learner can see
 * it without going back.
 *
 * Built from the stage's own parts. A part only clears when its answer is
 * right (or revealed), so the right answers ARE the learner's finished
 * result: a sort gives one group per bucket, a pick its right option, a
 * pick-all its right options. Other kinds of part are left out. Pure, so it
 * is tested on its own (recap.test.ts). */

import type { BucketKey, ExtensionDef } from "./types";

export interface RecapGroup {
  /** "Put in the scope", "The time window". */
  title: string;
  items: string[];
}

const BUCKET_ORDER: BucketKey[] = ["in", "out", "ask"];

export function stageRecap(ext: ExtensionDef): RecapGroup[] {
  if (!ext.recap) return [];
  const stage = ext.stages[ext.recap.stage];
  if (!stage) return [];
  const out: RecapGroup[] = [];
  for (const p of stage.parts) {
    if (p.kind === "buckets") {
      for (const b of BUCKET_ORDER) {
        const items = p.items.filter((it) => it.bucket === b).map((it) => it.label);
        if (items.length) out.push({ title: p.labels[b], items });
      }
    } else if (p.kind === "pick" || p.kind === "pickAll") {
      const items = p.options.filter((o) => o.correct).map((o) => o.text);
      if (items.length) out.push({ title: p.title, items });
    }
  }
  return out;
}

/** Whether the recap shows on this stage (every stage after the one it recaps). */
export function recapShowsOn(ext: ExtensionDef, stageIndex: number): boolean {
  return !!ext.recap && stageIndex > ext.recap.stage && stageRecap(ext).length > 0;
}
