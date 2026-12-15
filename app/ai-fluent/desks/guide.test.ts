import { describe, expect, it } from "vitest";
import { TRACKS, practisesOf, resolveTrack, type LoopTurn, type Track } from "@/app/ai-cleared/engine/types";
import { realDataCheck, ruleFindings, strictVerdict } from "@/app/ai-cleared/engine/rules";
import { getFluentModule } from "../manifests";

/* The Do-this box on every AI Fluent practice turn (UAT 12-14, point 17):
 * steps to tick, the shape of a good prompt and a hint, on every turn of
 * every module on every desk. The copy rules are checked here so a slip
 * fails a test, not a learner: plain words, no em-dashes, no "simply" or
 * "just", "your company" never "your firm" or "the firm", no tool named outright (the
 * player fills {{tool}}), nothing a desk's own leak check would stop, and
 * a shape that is a skeleton with gaps, never a finished prompt. */

const MODULES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

type Found = { where: string; turn: LoopTurn; track: Track; n: number; first: boolean };

function everyTurn(): Found[] {
  const out: Found[] = [];
  for (const n of MODULES) {
    const manifest = getFluentModule(n)!;
    const seen = new Set<unknown>();
    for (const track of TRACKS) {
      const r = resolveTrack(manifest, track);
      /* a desk that falls back to General is the same block: check it once */
      if (seen.has(r.block)) continue;
      seen.add(r.block);
      practisesOf(r.block).forEach((p, pi) => {
        if (p.kind !== "loop") return;
        p.turns.forEach((turn, ti) => out.push({ where: `module ${n}, ${r.track}, practice ${pi + 1}, turn ${ti + 1}`, turn, track: r.track, n, first: ti === 0 && !!p.starter }));
      });
    }
  }
  return out;
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const texts = (t: LoopTurn) => [...(t.steps ?? []), t.shape ?? "", t.hint ?? ""].filter(Boolean);

describe("AI Fluent Do-this guides", () => {
  const turns = everyTurn();

  it("covers every turn", () => {
    expect(turns.length).toBeGreaterThan(100);
  });

  it("every turn has 2 to 4 steps, each under 12 words", () => {
    const bad: string[] = [];
    for (const { where, turn } of turns) {
      const s = turn.steps ?? [];
      if (s.length < 2 || s.length > 4) bad.push(`${where}: ${s.length} steps`);
      for (const step of s) if (words(step) >= 12) bad.push(`${where}: "${step}" is ${words(step)} words`);
    }
    expect(bad).toEqual([]);
  });

  it("every turn has a hint of one or two sentences", () => {
    const bad: string[] = [];
    for (const { where, turn } of turns) {
      if (!turn.hint?.trim()) bad.push(`${where}: no hint`);
      else if ((turn.hint.match(/[.!?](\s|$)/g) ?? []).length > 2) bad.push(`${where}: hint runs past two sentences`);
    }
    expect(bad).toEqual([]);
  });

  it("every turn but a weak starter has a shape with gaps", () => {
    const bad: string[] = [];
    for (const { where, turn, first } of turns) {
      if (first) {
        if (turn.shape) bad.push(`${where}: the weak starter send has no shape`);
        continue;
      }
      if (!turn.shape) bad.push(`${where}: no shape`);
      else if ((turn.shape.match(/\[[^\]]+\]/g) ?? []).length < 1) bad.push(`${where}: the shape has no [gaps]`);
    }
    expect(bad).toEqual([]);
  });

  it("follows the copy rules", () => {
    const bad: string[] = [];
    for (const { where, turn } of turns) {
      for (const s of texts(turn)) {
        if (/[–—]/.test(s)) bad.push(`${where}: a dash in "${s}"`);
        if (/\b(simply|just)\b/i.test(s)) bad.push(`${where}: "simply" or "just" in "${s}"`);
        if (/\b(your|the) firm\b/i.test(s)) bad.push(`${where}: "firm" in "${s}"`);
        if (/\btap\b/i.test(s)) bad.push(`${where}: "tap" in "${s}" (the player says click)`);
        if (/\b(Copilot|ChatGPT|Gemini|Claude)\b/.test(s)) bad.push(`${where}: a tool named in "${s}"`);
        const slots = s.match(/\{\{[^}]*\}\}/g) ?? [];
        for (const slot of slots) if (slot !== "{{tool}}") bad.push(`${where}: unknown slot ${slot}`);
        if (/\b(organize|summarize|prioritize|analyze|color)\b/i.test(s)) bad.push(`${where}: American spelling in "${s}"`);
      }
    }
    expect(bad).toEqual([]);
  });

  /* A learner copies the shape, or follows a step, word for word: none of
   * it may trip the desk's own leak check. */
  it("nothing in a guide trips its desk's leak check", () => {
    const bad: string[] = [];
    for (const { where, turn, n, track } of turns) {
      const block = resolveTrack(getFluentModule(n)!, track).block;
      if (!block.dataPack) continue;
      for (const s of texts(turn)) {
        const hits = ruleFindings(s, block.dataPack);
        if (realDataCheck(s, block.dataPack) || strictVerdict(hits) !== "ok") bad.push(`${where}: ${hits.map((h) => h.text).join(", ")} in "${s}"`);
      }
    }
    expect(bad).toEqual([]);
  });
});
