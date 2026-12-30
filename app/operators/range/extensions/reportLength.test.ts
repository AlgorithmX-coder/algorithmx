import { describe, expect, it } from "vitest";
import { EXTENSION_MODULES, extensionFor } from "./index";
import type { ComposeSlot, ExtensionDef } from "./types";

/* The report a learner builds (a "compose" part) must not be solvable by
 * length. Standard: the right line is never the longest option in its slot.
 * It must not swap one giveaway for another either, so the right line's place
 * by length (middle, shortest) also moves around inside each extension.
 *
 * If a slot fails, add real detail to a wrong line, still plainly wrong for
 * the reason it gives. Do not cut facts out of the right one. */

/** Slots that truly cannot meet the rule, as "module: slot label", each with a comment saying why. */
const MAY_BE_LONGEST = new Set<string>([]);

/** The right line's place by length: 1 is the longest (a tie for longest counts as the longest). */
function lengthRank(slot: ComposeSlot): number {
  const right = slot.options.find((o) => o.correct);
  if (!right) throw new Error(`no right line in "${slot.label}"`);
  return slot.options.filter((o) => o.text.length > right.text.length).length + 1;
}

describe.each(EXTENSION_MODULES.map((n) => [n, extensionFor(n) as ExtensionDef] as const))("report lines in the extension for module %i", (n, ext) => {
  const slots = ext.stages.flatMap((s) => s.parts).flatMap((p) => (p.kind === "compose" ? p.slots : []));

  it("has a report to build", () => {
    expect(slots.length).toBeGreaterThan(0);
  });

  it("never makes the right line the longest in its slot", () => {
    const longest = slots.filter((s) => lengthRank(s) === 1 && !MAY_BE_LONGEST.has(`${n}: ${s.label}`)).map((s) => `${s.label} [${s.options.map((o) => `${o.correct ? "right " : ""}${o.text.length}`).join(", ")}]`);
    expect(longest).toEqual([]);
  });

  it("moves the right line's place by length around: no one place in more than two thirds of the slots", () => {
    const ranks = slots.map(lengthRank);
    for (const r of new Set(ranks)) expect(ranks.filter((x) => x === r).length / ranks.length, `place ${r} in ${ranks.join(",")}`).toBeLessThanOrEqual(2 / 3);
  });
});
