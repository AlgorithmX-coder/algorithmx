import { describe, expect, it } from "vitest";
import { EXTENSION_MODULES, extensionFor } from "./index";
import type { ExtensionPart } from "./types";

/* The last hint used to hand over the answer: the lines to flag, the items in
 * each group, the order, the value to type. The reveal is there for that. A
 * hint says where to look and what to compare. */

const all = EXTENSION_MODULES.flatMap((n) => extensionFor(n)!.stages.flatMap((s) => s.parts).map((p) => [`module ${n}: ${p.id}`, p] as [string, ExtensionPart]));
const words = (s: string) => s.toLowerCase().match(/[a-z0-9./:_-]+/g) ?? [];
/** Whether `hint` repeats `run` words of `text` in a row. */
const quotes = (hint: string, text: string, run: number) => {
  const h = ` ${words(hint).join(" ")} `;
  const t = words(text);
  return t.some((_, i) => i + run <= t.length && h.includes(` ${t.slice(i, i + run).join(" ")} `));
};

/** Module 1's stage goal already prints the method's order, so its hint may say what each step is for. */
const METHOD_IN_GOAL = "module 1: order";

describe("the second hint never gives the answer", () => {
  it.each(all)("%s", (id, p) => {
    const hint = p.hints[1];
    // "Four belong: ...", "Three are in: ...", "Five lines broke a rule: ...": a list of the answers.
    expect(hint).not.toMatch(/^(In|Out|Critical|Private data): |^(Two|Three|Four|Five|Six|Seven)\b[^.]*:/);
    if (p.kind === "log") for (const ln of p.lines) if (ln.rule && /\d\d:\d\d/.test(ln.time)) expect(hint).not.toContain(ln.time);
    if (p.kind === "answer") for (const a of p.accept) expect(hint.toLowerCase()).not.toMatch(new RegExp(`(^|[^a-z0-9])${a.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`));
    if (p.kind === "pick" || p.kind === "pickAll") for (const o of p.options) if (o.correct) expect(quotes(hint, o.text, 5), o.text).toBe(false);
    if (p.kind === "order" && id !== METHOD_IN_GOAL) {
      const at = [...p.cards].sort((a, b) => a.step - b.step).map((c) => hint.toLowerCase().indexOf(c.tag.toLowerCase()));
      expect(at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1]))).toBe(false);
    }
  });
});
