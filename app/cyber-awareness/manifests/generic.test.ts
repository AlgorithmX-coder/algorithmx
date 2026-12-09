import { describe, expect, it } from "vitest";
import { GENERIC_FIRM, fill } from "@/app/ai-cleared/engine/types";
import { getAwarenessModule } from "./index";
import { getFluentModule } from "@/app/ai-fluent/manifests/index";

/* Owner ruling, 2026-12-09: every Cyber Secured seat gets the same course
 * and we hold nothing about the buyer's company. Every line of Cyber
 * Awareness and AI Fluent must read naturally with the one generic view:
 * the practice company (Marlow Fenwick LLP) inside the scenarios, and
 * "your manager or IT team" as whoever the learner tells. */

const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const modules = [
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ name: `Cyber Awareness ${n}`, m: getAwarenessModule(n) })),
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ({ name: `AI Fluent ${n}`, m: getFluentModule(n) })),
];
const filled = (m: unknown) => strings(m).map((s) => fill(s, { firm: GENERIC_FIRM, tool: "copilot" }));

describe("Cyber Awareness and AI Fluent with the generic view", () => {
  it.each(modules)("$name leaves no firm or class slot behind", ({ m }) => {
    expect(m).toBeTruthy();
    for (const s of filled(m)) expect(s).not.toMatch(/\{\{(firm|class)\./);
  });

  it.each(modules)("$name names no firm AI policy or named contact", ({ m }) => {
    for (const s of filled(m)) {
      expect(s).not.toMatch(/firm's approved|approved AI|tools? .{0,30} has approved|firm's AI tool|'s named contact|data protection lead/i);
      expect(s).not.toMatch(/Nobody at Marlow Fenwick/);
    }
  });

  it.each(modules)("$name never starts a sentence with a lower-case contact", ({ m }) => {
    /* A text that is the slot alone (a "to" field) is not a sentence. */
    for (const s of filled(m)) if (s !== GENERIC_FIRM.contactName) expect(s).not.toMatch(/(^|[.!?]\s+|\n)your manager or IT team/);
  });
});
