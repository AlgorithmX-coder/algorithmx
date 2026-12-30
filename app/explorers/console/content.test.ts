import { describe, expect, it } from "vitest";

const CASES = import.meta.glob("./case1*.ts", { eager: true }) as Record<string, Record<string, unknown>>;
const RUNTIME = import.meta.glob("./ConsoleRuntime.tsx", { eager: true, query: "?raw", import: "default" }) as Record<string, string>;

type Pick = { t: "build"; prompt: string; need: number; parts: { label: string; good: boolean }[]; bad?: string };
const NUM = ["zero", "one", "two", "three", "four", "five"];

/** Every pick-several question in a case, wherever it sits. */
function picks(v: unknown): Pick[] {
  if (Array.isArray(v)) return v.flatMap(picks);
  if (!v || typeof v !== "object") return [];
  const own = (v as Pick).t === "build" ? [v as Pick] : [];
  return [...own, ...Object.values(v).flatMap(picks)];
}

describe("a wrong answer on a pick-several question, Cases 011 to 015 (UAT sheet 15)", () => {
  const all = Object.entries(CASES).flatMap(([file, mod]) => picks(Object.values(mod)).map((q) => ({ file, q })));
  it("says its own line, about its own question", () => {
    expect(all.length).toBe(33);
    for (const { file, q } of all) expect(q.bad, `${file}: ${q.prompt}`).toBeTruthy();
    expect(new Set(all.map(({ q }) => q.bad)).size).toBe(all.length);
  });
  it("asks for the right number and never reads out a right answer", () => {
    for (const { q } of all) {
      const n = q.bad!.match(/\bPick the (one|two|three|four|five)\b/)?.[1];
      if (n) expect(NUM.indexOf(n), q.prompt).toBe(q.need);
      expect(q.parts.filter((p) => p.good)).toHaveLength(q.need);
      for (const p of q.parts.filter((x) => x.good)) expect(q.bad!.toLowerCase()).not.toContain(p.label.toLowerCase());
    }
  });
  it("falls back to a line that fits any question", () => {
    const src = RUNTIME["./ConsoleRuntime.tsx"];
    expect(src).not.toMatch(/unguessable parts/);
    expect(src).toContain("Not quite. Check each of your picks, then try again.");
  });
});
