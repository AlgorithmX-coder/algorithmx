import { describe, expect, it } from "vitest";
import { TOOL_LABEL, TRACKS, chooseForTool, resolveTrack, type ModuleManifest, type ProveItem, type Tool } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_LIST, getFluentModule } from "@/app/ai-fluent/manifests";
import { ADDON_LIST, MODULE_LIST, getModule } from "@/app/ai-cleared/manifests";

/* The quiz is fair only if the right answer cannot be spotted by its look.
 * Every choose item: at least three options, none repeated, the answer one
 * of them, and the options within 35 percent of each other in length (the
 * longest divided by the shortest), so the right one is never the obvious
 * long one. A situation, when there is one, sits in `scenario` and the
 * stem is the question alone. An option worded per tool ({{copilot|A|B}})
 * is measured as each tool's learner reads it. */

const TOOLS = Object.keys(TOOL_LABEL) as Tool[];

const MAX_RATIO = 1.35;

type Where = { where: string; item: Extract<ProveItem, { kind: "choose" }> };

/* Every choose item a module can show: each track's own block, each
 * track's resolved block (a desk falling back to another), and the final
 * assessment's shared bank. */
function chooseItems(course: string, m: ModuleManifest): Where[] {
  const out: Where[] = [];
  const add = (items: ProveItem[], where: string) => {
    for (const item of items) if (item.kind === "choose") out.push({ where: `${course} module ${m.n}, ${where}: "${item.stem}"`, item });
  };
  for (const [track, block] of Object.entries(m.tracks)) if (block) add(block.prove, track);
  for (const track of TRACKS) add(resolveTrack(m, track).block.prove, `${track} (resolved)`);
  add(m.final?.bank ?? [], "final bank");
  return out;
}

const COURSES: { name: string; modules: () => ModuleManifest[] }[] = [
  { name: "AI Fluent", modules: () => FLUENT_MODULE_LIST.map((s) => getFluentModule(s.n)!) },
  { name: "AI Cleared", modules: () => MODULE_LIST.map((s) => getModule(s.n)!) },
  { name: "AI Cleared add-ons", modules: () => ADDON_LIST.map((s) => getModule(s.n)!) },
];

describe.each(COURSES)("$name quiz options", ({ name, modules }) => {
  const items = modules().flatMap((m) => chooseItems(name, m));

  it("has choose items to check", () => {
    expect(items.length).toBeGreaterThan(50);
  });

  it("gives every item at least three different options and an answer among them", () => {
    const bad: string[] = [];
    for (const { where, item } of items) {
      if (item.options.length < 3) bad.push(`${where}: ${item.options.length} options`);
      if (new Set(item.options.map((o) => o.trim().toLowerCase())).size !== item.options.length) bad.push(`${where}: a repeated option`);
      if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length) bad.push(`${where}: answer ${item.answer} out of range`);
    }
    expect(bad).toEqual([]);
  });

  it(`keeps every item's options within ${MAX_RATIO} of each other in length`, () => {
    const bad: string[] = [];
    for (const { where, item } of items) {
      for (const tool of TOOLS) {
        const lens = item.options.map((o) => chooseForTool(o, tool).length);
        const ratio = Math.max(...lens) / Math.min(...lens);
        if (ratio > MAX_RATIO) bad.push(`${where} (${tool}): ${ratio.toFixed(2)} (${lens.join(", ")})`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("keeps a situation apart from its question", () => {
    const bad: string[] = [];
    for (const { where, item } of items) {
      if (item.scenario !== undefined && !item.scenario.trim()) bad.push(`${where}: empty scenario`);
      if (!item.stem.trim()) bad.push(`${where}: empty stem`);
    }
    expect(bad).toEqual([]);
  });
});
