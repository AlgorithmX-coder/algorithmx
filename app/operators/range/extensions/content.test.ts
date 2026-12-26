import { describe, expect, it } from "vitest";
import { EXTENSIONS, EXTENSION_MODULES, extensionFor } from "./index";
import { CURRICULUM } from "../curriculum";
import { markBuckets, markCompose, markLog, markOrder, reveal } from "./marking";
import type { ExtensionDef } from "./types";

/* Every registered extension is playable to the end: each part has a right
 * answer the marking accepts, ids are unique, and the copy follows the house
 * rules (no em-dashes, never "firm", no prices). */

function allText(ext: ExtensionDef): string {
  return JSON.stringify(ext);
}

describe.each(EXTENSION_MODULES.map((n) => [n, extensionFor(n) as ExtensionDef] as const))("extension for module %i", (n, ext) => {
  it("belongs to a real module and is registered under its number", () => {
    expect(ext.moduleNo).toBe(n);
    expect(CURRICULUM.some((m) => m.no === n)).toBe(true);
  });

  it("has unique part ids inside each stage, and every part can be solved", () => {
    for (const stage of ext.stages) {
      const ids = stage.parts.map((p) => p.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const p of stage.parts) {
        expect(p.hints).toHaveLength(2);
        if (p.kind === "buckets") expect(markBuckets(p.items, reveal.buckets(p.items)).solved).toBe(true);
        if (p.kind === "pick") expect(p.options.filter((o) => o.correct)).toHaveLength(1);
        if (p.kind === "pickAll") expect(p.options.some((o) => o.correct)).toBe(true);
        if (p.kind === "log") {
          for (const ln of p.lines) if (ln.rule) expect(p.rules).toContain(ln.rule);
          expect(p.lines.some((ln) => ln.rule)).toBe(true);
          expect(p.lines.some((ln) => !ln.rule)).toBe(true);
          expect(markLog(p.lines, reveal.log(p.lines)).solved).toBe(true);
        }
        if (p.kind === "order") {
          expect(p.cards.map((c) => c.step).sort()).toEqual(p.cards.map((_, i) => i));
          expect(markOrder(p.cards, reveal.order(p.cards)).solved).toBe(true);
        }
        if (p.kind === "compose") {
          for (const s of p.slots) expect(s.options.filter((o) => o.correct)).toHaveLength(1);
          expect(markCompose(p.slots, reveal.compose(p.slots)).solved).toBe(true);
        }
      }
    }
  });

  it("follows the copy rules", () => {
    const t = allText(ext);
    expect(t).not.toMatch(/\u2014/); // em-dash
    expect(t).not.toMatch(/\bfirms?\b/i);
    expect(t).not.toMatch(/£|\bprice\b/i);
  });

  it("keeps three questions to talk through and a flag", () => {
    expect(ext.debrief.talk).toHaveLength(3);
    expect(ext.debrief.flag).toMatch(/^flag\{[a-z0-9_]+\}$/);
  });
});

describe("Module 1 extension (The Kickoff Pack)", () => {
  const ext = EXTENSIONS[1];
  it("runs the four approved stages", () => {
    expect(ext.stages.map((s) => s.title)).toEqual(["Draft the scope", "Audit the log", "Order the plan", "Disclose"]);
  });
  it("audits nine lines, five of them slips, one per rule", () => {
    const log = ext.stages[1].parts[0];
    expect(log.kind).toBe("log");
    if (log.kind !== "log") return;
    expect(log.lines).toHaveLength(9);
    const slips = log.lines.filter((l) => l.rule).map((l) => l.rule);
    expect(slips).toHaveLength(5);
    expect(new Set(slips).size).toBe(5);
  });
  it("keeps the owning-up slot about the teammate's slip", () => {
    const note = ext.stages[3].parts[0];
    if (note.kind !== "compose") throw new Error("stage 4 is the note");
    const own = note.slots[note.slots.length - 1];
    expect(own.label).toBe("Owning up");
    expect(own.options.find((o) => o.correct)?.text).toMatch(/Tillstone/);
  });
});
