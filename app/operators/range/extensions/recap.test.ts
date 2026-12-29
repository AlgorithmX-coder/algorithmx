import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { recapShowsOn, stageRecap } from "./recap";

/* Stage 2 checks Kit's log against "the scope you just drafted", so the
 * agreed scope from stage 1 is shown again on every later stage. */

const ext = EXTENSIONS[1];

describe("the agreed scope recap (Module 1 extension)", () => {
  const groups = stageRecap(ext);
  const byTitle = Object.fromEntries(groups.map((g) => [g.title, g.items]));

  it("recaps stage 1 and shows on stages 2 to 4 only", () => {
    expect(ext.recap?.stage).toBe(0);
    expect([0, 1, 2, 3].map((i) => recapShowsOn(ext, i))).toEqual([false, true, true, true]);
  });

  it("lists what is in, out and still to ask, as the sort left them", () => {
    expect(byTitle["Put in the scope"]).toHaveLength(3);
    expect(byTitle["Leave out"]).toHaveLength(3);
    expect(byTitle["Ask Dan first"]).toHaveLength(2);
    expect(byTitle["Leave out"].join(" ")).toMatch(/tillstone/);
  });

  it("carries the window, the contact and only the right ground rules", () => {
    expect(byTitle["The time window"]).toEqual([expect.stringMatching(/18:00 to 22:00/)]);
    expect(byTitle["The emergency contact"]).toEqual([expect.stringMatching(/duty line/)]);
    const rules = byTitle["The ground rules"].join(" ");
    expect(rules).toMatch(/load testing/);
    expect(rules).not.toMatch(/No screenshots|Keep copies of member data/);
  });

  it("is empty for an extension with no recap", () => {
    expect(stageRecap({ ...ext, recap: undefined })).toEqual([]);
    expect(recapShowsOn({ ...ext, recap: undefined }, 1)).toBe(false);
  });
});
