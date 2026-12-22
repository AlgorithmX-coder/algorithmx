import { describe, expect, it } from "vitest";
import { resolveTrack, type ReportsPractise } from "@/app/ai-cleared/engine/types";
import { reportVerdict } from "@/app/corporate-v2/modules/cyber-m8/logic";
import { getAwarenessModule } from "./index";

/* Module 8, UAT 2026-12-22: Learn 7 says "Disconnect only if IT says so: do
 * not pull the plug, switch off or wipe anything on your own", so the
 * practice day marks unplugging the laptop on your own as a mistake, not
 * as safe. */

const m8 = getAwarenessModule(8)!;
const rp = resolveTrack(m8, "general").block.practise as ReportsPractise;
const link = rp.incidents.find((i) => i.art === "link")!;
const unplug = link.meanwhile.findIndex((o) => /^Unplug the laptop/.test(o.label));
const best = (list: { grade: string }[]) => list.findIndex((o) => o.grade === "best");
const useful = link.details.flatMap((x, i) => (x.useful ? [i] : []));

describe("Module 8 practice: unplugging on your own", () => {
  it("is taught against in Learn", () => {
    const cards = m8.learn.flatMap((l) => (l.kind === "cards" ? l.cards ?? [] : []));
    expect(cards.find((c) => c.title === "Disconnect only if IT says so")!.body).toMatch(/Do not pull the plug/);
  });

  it("is marked wrong, and says why in the Learn card's words", () => {
    expect(unplug).toBeGreaterThanOrEqual(0);
    const o = link.meanwhile[unplug];
    expect(o.grade).toBe("wrong");
    expect(o.why).toMatch(/Do not pull the plug/);
    expect(o.why).toMatch(/only if IT asks/);
  });

  it("makes the tester's report 'Not quite'; the best move still marks right", () => {
    const base = { route: best(link.route), details: useful, checked: true, sent: true };
    expect(reportVerdict(link, { ...base, meanwhile: unplug })).toBe("wrong");
    expect(reportVerdict(link, { ...base, meanwhile: best(link.meanwhile) })).toBe("right");
  });
});
