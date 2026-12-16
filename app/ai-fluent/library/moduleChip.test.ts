import { describe, expect, it } from "vitest";
import { practisesOf, resolveTrack, type Track } from "@/app/ai-cleared/engine/types";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";
import { NOTHING_SENT_CHIP, OWN_WORK_CHIP, PRACTICE_SENDS, chipFor } from "@/app/corporate-v2/player/practice/disclosure";
import { moduleChip } from "@/app/corporate-v2/player/moduleChip";

/* The library's modules are not in the edition 1 module list, so the
 * every-module chip test (player/moduleChip.test.ts) is repeated over
 * them here: Learn, Check and Result never say "nothing is sent" in a
 * module where a practice sends. */
const sends = (kind: string) => (PRACTICE_SENDS[kind as keyof typeof PRACTICE_SENDS]?.model ?? "none") !== "none";
const all = Object.values(LIBRARY_MANIFESTS).flatMap((m) => (m ? (Object.keys(m.tracks) as Track[]).map((track) => ({ m, track })) : []));
const screenChip = (prs: ReturnType<typeof practisesOf>) => moduleChip(prs) ?? NOTHING_SENT_CHIP;

describe("the library's top bar chip off the practice steps", () => {
  it("covers the library's modules", () => {
    expect(all.some(({ m }) => m.n === 401)).toBe(true);
    expect(all.length).toBeGreaterThan(20);
  });

  it("never says nothing is sent where a practice sends, and is that practice's chip", () => {
    for (const { m, track } of all) {
      const prs = practisesOf(resolveTrack(m, track).block);
      const sendingChips = prs.filter((p) => sends(p.kind)).map((p) => chipFor(p));
      if (sendingChips.length) {
        expect(screenChip(prs), `${m.n} ${track}`).not.toBe(NOTHING_SENT_CHIP);
        expect(sendingChips, `${m.n} ${track}`).toContain(screenChip(prs));
      } else expect(screenChip(prs), `${m.n} ${track}`).toBe(NOTHING_SENT_CHIP);
    }
  });

  it("gives Module 401, the finish on the learner's own work, the brackets chip", () => {
    const m = LIBRARY_MANIFESTS[401]!;
    const track = Object.keys(m.tracks)[0] as Track;
    expect(screenChip(practisesOf(resolveTrack(m, track).block))).toBe(OWN_WORK_CHIP);
  });
});
