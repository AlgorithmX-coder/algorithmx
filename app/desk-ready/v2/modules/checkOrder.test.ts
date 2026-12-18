import { describe, expect, it } from "vitest";
import { MODULES } from "./index";

/* Where the right answer sits in each "Pick one" quick-check question.
 * The options are shuffled again on screen, but the order written here is
 * what shows before that and what every author copies, so it must not lean
 * on one place (UAT 18 Dec: "keep mixing up the order"). */

const choices = Object.entries(MODULES).flatMap(([id, m]) =>
  m.lessons.flatMap((l) => l.check.flatMap((q) => (q.kind === "choice" ? [{ id, lesson: l.id, q }] : []))),
);

describe("quick-check right answers are well mixed", () => {
  it("every question has exactly one right answer", () => {
    for (const { lesson, q } of choices) expect(q.options.filter((o) => o.correct).length, `${lesson}: ${q.q}`).toBe(1);
  });

  it("across the course, no one place holds more than 45% of the right answers", () => {
    const three = choices.filter(({ q }) => q.options.length === 3);
    expect(three.length).toBeGreaterThan(30);
    const at = [0, 0, 0];
    for (const { q } of three) at[q.options.findIndex((o) => o.correct)]++;
    for (const n of at) expect(n / three.length).toBeLessThanOrEqual(0.45);
  });

  it("in each module, no one place holds more than 60% of the right answers", () => {
    for (const id of Object.keys(MODULES)) {
      const mine = choices.filter((c) => c.id === id && c.q.options.length === 3);
      if (mine.length < 4) continue;
      const at = [0, 0, 0];
      for (const { q } of mine) at[q.options.findIndex((o) => o.correct)]++;
      for (const n of at) expect(n / mine.length, `${id}: ${at.join(" / ")}`).toBeLessThanOrEqual(0.6);
    }
  });
});
