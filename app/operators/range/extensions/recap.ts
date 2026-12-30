/* The agreed result of earlier stages, shown again on the stages after them
 * (ExtensionDef.recap). Module 1's extension uses it for the scope: stage 1
 * drafts it, and stages 2 to 4 are checked against it, so the learner can see
 * it without going back. A later extension can recap more than one stage
 * (what was found in stages 2 and 3, on the report in stage 4).
 *
 * Built from the stage's own parts. A part only clears when its answer is
 * right (or revealed), so the right answers ARE the learner's finished
 * result: a sort gives one group per bucket, a pick its right option, a
 * pick-all its right options, a typed answer the answer (or its own recap
 * lines), a probe its own recap lines, a log its flagged lines (with their
 * time when the log keeps clock times), an order its cards in the right
 * order with the word for each place. A compose part is left out.
 * Pure, so it is tested on its own (recap.test.ts). */

import type { BucketKey, ExtensionDef } from "./types";

export interface RecapGroup {
  /** "Put in the scope", "The time window". */
  title: string;
  items: string[];
  /** The stage it comes from, from 0. */
  stage: number;
}

const BUCKET_ORDER: BucketKey[] = ["in", "out", "ask"];

/** The stages an extension recaps, lowest first. */
export function recapStages(ext: ExtensionDef): number[] {
  if (!ext.recap) return [];
  const s = Array.isArray(ext.recap.stage) ? ext.recap.stage : [ext.recap.stage];
  return [...new Set(s.filter((i) => Number.isInteger(i) && i >= 0 && i < ext.stages.length))].sort((a, b) => a - b);
}

/** The recap groups, from every recapped stage before `before` (all of them when it is left out). */
export function stageRecap(ext: ExtensionDef, before: number = Infinity): RecapGroup[] {
  const out: RecapGroup[] = [];
  for (const si of recapStages(ext)) {
    if (si >= before) continue;
    if (ext.recap?.skip?.some((s) => s.stage === si && s.on === before)) continue;
    for (const p of ext.stages[si].parts) {
      if (p.kind === "buckets") {
        for (const b of BUCKET_ORDER) {
          const items = p.items.filter((it) => it.bucket === b).map((it) => it.label);
          if (items.length) out.push({ title: p.labels[b], items, stage: si });
        }
      } else if (p.kind === "pick" || p.kind === "pickAll") {
        const items = p.options.filter((o) => o.correct).map((o) => o.text);
        if (items.length) out.push({ title: p.title, items, stage: si });
      } else if (p.kind === "answer") {
        const items = p.recap ?? (p.accept[0] ? [p.accept[0]] : []);
        if (items.length) out.push({ title: p.title, items, stage: si });
      } else if (p.kind === "log") {
        // The flagged lines, each with what it broke or leaks. A clock time goes
        // in front, because a later finding cites it; a bare line number does not.
        const items = p.lines.filter((ln) => ln.rule).map((ln) => `${/^\d+$/.test(ln.time) ? "" : `${ln.time} `}${ln.text.trim()} (${ln.rule}${ln.also ? `, and ${ln.also.charAt(0).toLowerCase()}${ln.also.slice(1)}` : ""})`);
        if (items.length) out.push({ title: p.title, items, stage: si });
      } else if (p.kind === "order") {
        // The cards in their right order, numbered, with the word for each place.
        const items = [...p.cards].sort((a, b) => a.step - b.step).map((c, i) => `${i + 1}. ${c.text} (${c.tag})`);
        if (items.length) out.push({ title: p.title, items, stage: si });
      } else if (p.kind === "probe" && p.recap?.length) {
        out.push({ title: p.title, items: p.recap, stage: si });
      }
    }
  }
  return out;
}

/** Whether the recap shows on this stage (every stage after the first one it recaps). */
export function recapShowsOn(ext: ExtensionDef, stageIndex: number): boolean {
  return stageRecap(ext, stageIndex).length > 0;
}

/** "From stage 1", "From stages 2 and 3": where the recap shown on this stage comes from. */
export function recapFrom(ext: ExtensionDef, stageIndex: number): string {
  const s = [...new Set(stageRecap(ext, stageIndex).map((g) => g.stage + 1))];
  if (s.length === 0) return "";
  if (s.length === 1) return `From stage ${s[0]}`;
  return `From stages ${s.slice(0, -1).join(", ")} and ${s[s.length - 1]}`;
}
