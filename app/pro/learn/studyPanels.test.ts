import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { run } from "./linuxSim";
import { LINUX_SCENARIOS } from "./linuxScenarios";
import type { LearnCard, WeekManifest } from "./types";

/* The terminal and code panels under Learn ideas never invent teaching or
 * output:
 *  - every command, and every line of code, is already in that idea's own
 *    text, word for word (or, for code, in the lab the topic runs);
 *  - an output is shown only where a simulator in this repo prints exactly
 *    that: Module 22's practice machine (linuxSim.ts), one per topic. */

const ALL = Object.entries((import.meta as unknown as { glob: (p: string, o: { eager: true; import: string }) => Record<string, WeekManifest> }).glob("../lessons/*/index.ts", { eager: true, import: "default" }));

/* Code taken word for word from a lab's own source, not from the idea's text. */
const CODE_FROM_LAB: Record<string, string> = {
  "m9t2": "app/pro/learn/SqlInjectionLab.tsx",
};

const cardText = (c: LearnCard) => [...c.body, ...(c.examples ?? [])].join("\n");
const panels = ALL.flatMap(([, w]) => w.topics.flatMap((t, ti) => t.learn.map((c, ci) => ({ w, t, ti, c, ci })))).filter((p) => p.c.terminal || p.c.code);

describe("terminal panels", () => {
  it("show only commands the idea's text already teaches, word for word", () => {
    for (const { t, c } of panels) for (const l of c.terminal?.lines ?? []) {
      expect(cardText(c), `${t.id} "${c.heading}": ${l.cmd}`).toContain(l.cmd);
    }
  });

  it("show an output only where Module 22's practice machine prints exactly that", () => {
    let checked = 0;
    for (const { w, t, ti, c } of panels) {
      if (!c.terminal) continue;
      const withOut = c.terminal.lines.some((l) => l.out);
      if (!withOut) continue;
      expect(w.id, `${t.id}: only Module 22 has a simulator to check outputs against`).toBe("module-22");
      /* a fresh copy of the topic's own practice machine, the lines run in order */
      let m = LINUX_SCENARIOS[ti].build();
      for (const l of c.terminal.lines) {
        const r = run(m, l.cmd);
        m = r.machine;
        if (!l.out) continue;
        const printed = ((r.result.out ?? "") + (r.result.err ? r.result.err + "\n" : "")).replace(/\n$/, "");
        expect(printed, `${t.id} "${c.heading}": ${l.cmd}`).toBe(l.out.join("\n"));
        checked++;
      }
    }
    expect(checked).toBeGreaterThanOrEqual(8);
  });
});

describe("code panels", () => {
  it("show only code already in the idea's text, or word for word from the topic's lab", () => {
    for (const { t, c } of panels) {
      if (!c.code) continue;
      const lab = CODE_FROM_LAB[t.id];
      if (lab) {
        const src = fs.readFileSync(path.join(process.cwd(), lab), "utf8");
        const joined = c.code.lines.join("\n");
        expect(src.includes(joined) || src.includes(c.code.lines.join("\\n")), `${t.id} "${c.heading}" from ${lab}`).toBe(true);
      } else {
        for (const line of c.code.lines) expect(cardText(c), `${t.id} "${c.heading}": ${line}`).toContain(line);
      }
    }
  });
  it("name the language or file in the title", () => {
    for (const { c } of panels) if (c.code) expect(c.code.title.length).toBeGreaterThan(0);
  });
});

describe("panel count", () => {
  it("matches the survey (update this when a panel is added on purpose)", () => {
    const list = panels.map(({ t, ci, c }) => `${t.id} c${ci + 1} ${c.terminal ? "terminal" : "code"}`);
    expect(list).toEqual([
      "m9t2 c1 code",
      "m9t2 c2 code",
      "m22t1 c2 terminal",
      "m22t1 c3 terminal",
      "m22t2 c1 terminal",
      "m22t2 c2 terminal",
      "m22t2 c3 terminal",
      "m22t3 c1 terminal",
      "m22t3 c2 terminal",
      "m22t4 c1 terminal",
      "m22t4 c2 terminal",
      "m22t5 c1 code",
      "m22t5 c2 terminal",
      "m22t5 c3 terminal",
    ]);
  });
});
