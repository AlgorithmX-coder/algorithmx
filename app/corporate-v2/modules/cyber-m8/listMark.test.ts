import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolveTrack, type ReportsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_8 } from "@/app/cyber-awareness/manifests/module8";
import { dayMark, reportVerdict, type ReportDraft } from "./logic";

/* UAT 12-24, Module 8 practice: a report sent wrong still showed a green
 * tick in the day's list. Now anything but a report sent right shows the
 * cross Module 5 draws (cyber-m5/listMark.test.ts); a right one keeps the
 * tick. */
const rp = resolveTrack(AWARENESS_MODULE_8, "general").block.practise as ReportsPractise;
const inc = rp.incidents[0];
const at = (list: { grade: string }[], g: string) => list.findIndex((o) => o.grade === g);
const useful = inc.details.flatMap((x, i) => (x.useful ? [i] : []));
const right: ReportDraft = { route: at(inc.route, "best"), details: useful, checked: true, meanwhile: at(inc.meanwhile, "best"), sent: true };
const wrong: ReportDraft = { ...right, route: at(inc.route, "wrong") };
const gap: ReportDraft = { ...right, details: useful.slice(1) };

describe("the day list's marks", () => {
  it("ticks a report sent right", () => {
    expect(reportVerdict(inc, right)).toBe("right");
    expect(dayMark(inc, right, false)).toBe("done");
  });
  it("crosses a report sent wrong", () => {
    expect(reportVerdict(inc, wrong)).toBe("wrong");
    expect(dayMark(inc, wrong, false)).toBe("done miss");
    expect(dayMark(inc, wrong, true)).toBe("done miss");
  });
  it("crosses a report sent with a gap, as Module 5 crosses anything not called right", () => {
    expect(reportVerdict(inc, gap)).toBe("safe");
    expect(dayMark(inc, gap, false)).toBe("done miss");
  });
  it("rings the open incident and leaves the rest blank until sent", () => {
    expect(dayMark(inc, { ...right, sent: false }, true)).toBe("now");
    expect(dayMark(inc, undefined, false)).toBe("");
  });
  it("is what the day list draws", () => {
    expect(readFileSync("app/corporate-v2/modules/cyber-m8/ReportsPractice.tsx", "utf8")).toMatch(/className=\{dayMark\(x, drafts\[i\], i === at\)\}/);
  });
});
