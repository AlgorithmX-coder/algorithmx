import { describe, expect, it } from "vitest";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { practisesOf, type LoopPractise, type Track } from "@/app/ai-cleared/engine/types";
import { fluentTurnReply } from "./scripted";

/* With no model (an outage, a refusal, the offline preview) every loop
 * turn's reply mentions nothing that is not in its own practice: every
 * capitalised word inside a sentence (a name, a place, a product) is found
 * in the practice the learner is looking at, and every figure is either in
 * it or worked out from two of its figures (a shortfall, a difference). A
 * figure may also come from the module itself: 101's run carries the
 * planted wrong count its next practice asks the learner to find. Edition 1
 * (modules 1 to 9) and the library's loops (101, 102, 401), every track. */

const PROMPTS = [
  "Summarise this.",
  "Write it up for my manager as three bullets.",
  "You are writing for the finance director, who has to decide on Thursday. From the attached file, give me a one-paragraph position, then the two items that need a decision, as two bullets. Under 120 words, plain English, no jargon.",
];

/* What the learner sees, without the offline replies. */
const seen = (x: unknown) => JSON.stringify(x, (k, v) => (k === "scripted" ? undefined : v));

const figures = (text: string) => (text.match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((f) => Number(f.replace(/,/g, "")));

/* A figure in the text, or the sum or difference of two of its figures. */
function figureFits(fig: string, text: string, module: string): boolean {
  if (text.includes(fig) || module.includes(fig)) return true;
  const want = Number(fig.replace(/,/g, ""));
  const have = [...new Set(figures(text))];
  return have.some((a) => have.some((b) => Math.abs(Math.abs(a - b) - want) < 0.005 || Math.abs(a + b - want) < 0.005));
}

/* Capitalised words that do not open a sentence, a line or a list item. */
function namesIn(reply: string): string[] {
  const out: string[] = [];
  for (const line of reply.split("\n")) {
    const body = line.replace(/^\s*(?:[-*]|\d+\.)\s+/, "").replace(/\*\*/g, "");
    const words = body.split(/\s+/).filter(Boolean);
    words.forEach((w, i) => {
      const prev = words[i - 1];
      if (i === 0 || /[.!?:]["')]?$/.test(prev ?? "")) return;
      const word = w.replace(/^[("'‘“]+|[)"'’”.,;:!?]+$/g, "");
      if (/^[A-Z][a-z]/.test(word) && word !== "I") out.push(word.replace(/'s$|’s$/, ""));
    });
  }
  return out;
}

const LOOPS: { label: string; loop: LoopPractise; module: string }[] = [];
for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 101, 102, 401]) {
  const m = getFluentModule(n);
  if (!m) throw new Error(`module ${n} missing`);
  for (const [track, block] of Object.entries(m.tracks) as [Track, NonNullable<(typeof m.tracks)[Track]>][]) {
    practisesOf(block).forEach((p, i) => {
      if (p.kind === "loop") LOOPS.push({ label: `module ${n} ${track} practice ${i}`, loop: p, module: seen(m) });
    });
  }
}

describe("the reply with no model fits its own practice", () => {
  it("finds the loops", () => {
    expect(LOOPS.length).toBeGreaterThanOrEqual(60);
    for (const n of ["module 101 ", "module 102 ", "module 401 "]) expect(LOOPS.some((l) => l.label.startsWith(n))).toBe(true);
  });

  it.each(LOOPS)("$label", ({ loop, module }) => {
    const text = seen(loop);
    loop.turns.forEach((turn, i) => {
      for (const prompt of PROMPTS) {
        const reply = fluentTurnReply(turn, prompt, i + 1, loop.material?.title);
        for (const fig of reply.replace(/^\s*\d+\.\s/gm, "").match(/\d[\d,.:]*\d|\d/g) ?? []) expect(figureFits(fig, text, module), `turn ${i + 1}: ${fig}`).toBe(true);
        for (const name of namesIn(reply)) expect(text, `turn ${i + 1}: ${name}`).toContain(name);
        expect(reply).not.toMatch(/overdue|disputed|escalate/i.test(text) ? /$^/ : /overdue|disputed|escalate/i);
      }
    });
  });
});
