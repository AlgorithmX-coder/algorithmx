import { describe, expect, it } from "vitest";
import { run } from "./linuxSim";
import { LINUX_SCENARIOS } from "./linuxScenarios";
import { STAGE_KIND } from "./studyAids";
import module22 from "../lessons/module22";
import type { WeekManifest } from "./types";

/* every module manifest under lessons/ */
const ALL = Object.values((import.meta as unknown as { glob: (p: string, o: { eager: true; import: string }) => Record<string, WeekManifest> }).glob("../lessons/*/index.ts", { eager: true, import: "default" }));

/* The Module 22 study aids: the terminal windows under Learn ideas must show
 * exactly what the topic's own practice machine prints, and the aids stay
 * switched off for every other module. */

describe("terminal windows in Module 22", () => {
  it("print exactly what the topic's practice machine prints", () => {
    let blocks = 0;
    module22.topics.forEach((topic, ti) => {
      for (const card of topic.learn) {
        if (!card.terminal) continue;
        blocks++;
        let m = LINUX_SCENARIOS[ti].build();
        for (const line of card.terminal.lines) {
          const r = run(m, line.cmd);
          m = r.machine;
          expect(r.result.err ?? "", `${topic.id} ${line.cmd}`).toBe("");
          const printed = (r.result.out ?? "").replace(/\n$/, "");
          expect(printed, `${topic.id} ${line.cmd}`).toBe((line.out ?? []).join("\n"));
        }
      }
    });
    expect(blocks).toBeGreaterThanOrEqual(2);
  });

  it("only teaches commands the topic already names in its text", () => {
    for (const topic of module22.topics) {
      const text = topic.learn.map((c) => [...c.body, ...(c.examples ?? [])].join(" ")).join(" ");
      for (const card of topic.learn) for (const line of card.terminal?.lines ?? []) {
        expect(text, line.cmd).toContain(line.cmd.split(" ")[0]);
      }
    }
  });
});

describe("study aids switch", () => {
  it("is on for Module 22 only", () => {
    expect(module22.studyAids).toBe(true);
    expect(ALL.length).toBeGreaterThan(10);
    expect(ALL.filter((w) => w.studyAids).map((w) => w.id)).toEqual(["module-22"]);
    expect(ALL.filter((w) => w.id !== "module-22").flatMap((w) => w.topics).flatMap((t) => t.learn).some((c) => c.terminal)).toBe(false);
  });
  it("labels Learn and See as theory, Try and Check as interactive", () => {
    expect(STAGE_KIND).toEqual({ learn: "theory", see: "theory", try: "interactive", check: "interactive" });
  });
});
