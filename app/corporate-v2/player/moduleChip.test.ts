import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { practisesOf, resolveTrack, type ModuleManifest, type Track } from "@/app/ai-cleared/engine/types";
import { manifestFor, moduleListFor } from "@/app/lib/courseModules";
import { MADE_UP_CHIP, NOTHING_SENT_CHIP, PRACTICE_SENDS, chipFor } from "./practice/disclosure";
import { moduleChip } from "./moduleChip";

/* Learn, Check and Result show the module's chip; each practice step shows
 * its own. A module where any practice sends what the learner types to a
 * model must never say "nothing is sent" on those screens. */
const COURSES = ["ai-cleared", "ai-fluent", "cyber-awareness"] as const;
const sends = (kind: string) => (PRACTICE_SENDS[kind as keyof typeof PRACTICE_SENDS]?.model ?? "none") !== "none";

function everyModule(): { course: string; m: ModuleManifest; track: Track }[] {
  const out: { course: string; m: ModuleManifest; track: Track }[] = [];
  for (const course of COURSES)
    for (const s of moduleListFor(course)) {
      const m = manifestFor(course, s.n);
      if (!m) continue;
      for (const track of Object.keys(m.tracks) as Track[]) out.push({ course, m, track });
    }
  return out;
}

/** The chip each non-practice screen shows (the shell's default when undefined). */
const screenChip = (m: ModuleManifest, track: Track) => moduleChip(practisesOf(resolveTrack(m, track).block)) ?? NOTHING_SENT_CHIP;

describe("the top bar chip off the practice steps", () => {
  const all = everyModule();

  it("covers every module of every course, on every track", () => {
    for (const course of COURSES) expect(all.some((x) => x.course === course), course).toBe(true);
  });

  it("never says nothing is sent in a module where a practice sends", () => {
    const sending = all.filter(({ m, track }) => practisesOf(resolveTrack(m, track).block).some((p) => sends(p.kind)));
    expect(sending.length, "at least one module sends to a model").toBeGreaterThan(0);
    for (const { course, m, track } of sending) expect(screenChip(m, track), `${course} ${m.n} ${track}`).not.toBe(NOTHING_SENT_CHIP);
  });

  it("is the sending practice's own chip", () => {
    for (const { course, m, track } of all) {
      const prs = practisesOf(resolveTrack(m, track).block);
      const sendingChips = prs.filter((p) => sends(p.kind)).map((p) => chipFor(p));
      if (sendingChips.length) expect(sendingChips, `${course} ${m.n} ${track}`).toContain(screenChip(m, track));
    }
  });

  it("keeps today's chip in a module that sends nothing", () => {
    for (const { course, m, track } of all) {
      const prs = practisesOf(resolveTrack(m, track).block);
      if (!prs.some((p) => sends(p.kind))) expect(screenChip(m, track), `${course} ${m.n} ${track}`).toBe(NOTHING_SENT_CHIP);
    }
  });

  it("prefers a practice's own words to the general line", () => {
    const loop = { kind: "loop" } as never;
    const sandbox = { kind: "sandbox" } as never;
    const spot = { kind: "spot" } as never;
    expect(moduleChip([spot])).toBeUndefined();
    expect(moduleChip([spot, sandbox])).toBe(MADE_UP_CHIP);
    expect(moduleChip([loop, sandbox])).toBe(chipFor(loop) === MADE_UP_CHIP ? MADE_UP_CHIP : chipFor(loop));
  });

  it("is the Player's chip on every screen until a practice step sets its own", () => {
    const src = readFileSync("app/corporate-v2/player/Player.tsx", "utf8");
    expect(src).toMatch(/const moduleWideChip = useMemo\(\(\) => moduleChip\(practises\), \[practises\]\);/);
    expect(src).toMatch(/let chip: string \| undefined = moduleWideChip;/);
    expect(src).toMatch(/chip = chipFor\(pr\);/);
    expect(src.match(/chip=\{chip\}/g)).toHaveLength(1);
  });
});
