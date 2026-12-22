import { describe, expect, it } from "vitest";
import { resolveTrack, type ReportsPractise } from "@/app/ai-cleared/engine/types";
import { getAwarenessModule } from "./index";

/* Module 8, UAT 2026-12-22: on the laptop left on the train, step 2's
 * details gave step 3 away ("I am ringing the train company's lost
 * property next", then the best move "Ring lost property"). Step 2 now says
 * nothing about lost property, while it is open beside step 3 either. */

const rp = resolveTrack(getAwarenessModule(8)!, "general").block.practise as ReportsPractise;
const laptop = rp.incidents.find((i) => i.art === "laptop")!;

describe("Module 8 practice: the laptop's details do not give step 3 away", () => {
  it("names lost property in no detail, and in no detail's reason", () => {
    for (const x of laptop.details) expect(`${x.text} ${x.why}`, x.text).not.toMatch(/lost property/i);
  });

  it("offers no step 1 answer that does the step 3 move (ringing lost property)", () => {
    for (const r of laptop.route) expect(`${r.label} ${r.desc ?? ""}`, r.label).not.toMatch(/(call|ring)\w* lost property/i);
    const email = laptop.route.find((r) => r.label === "Email IT from your phone")!;
    expect(email.grade, "same marking as before").toBe("ok");
    expect(email.why).toMatch(/an email may sit unread until the morning/);
  });

  it("still makes ringing lost property the best move while you wait", () => {
    const best = laptop.meanwhile.find((o) => o.grade === "best")!;
    expect(best.label).toMatch(/^Ring lost property/);
  });

  it("keeps the model report in step with the useful details", () => {
    expect(laptop.details.find((x) => /not done anything else/.test(x.text))?.useful).toBe(true);
    expect(laptop.model.lines.join(" ")).toMatch(/I haven't done anything else yet/);
    expect(laptop.model.lines.join(" ")).not.toMatch(/lost property/i);
  });
});
