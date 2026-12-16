import { describe, expect, it } from "vitest";
import { practisesOf, type CallsPractise, type InspectPractise, type SpotPractise } from "../engine/types";
import { MODULE_1 } from "./module1";
import { MODULE_3 } from "./module3";
import { MODULE_4 } from "./module4";
import { MODULE_6 } from "./module6";
import { MODULE_7 } from "./module7";
import { CLOCK_SHAPE, meetingDate, meetingOf, spotTaskbar } from "@/app/corporate-v2/modules/fluent-check/logic";
import { hangUpAt, redButtonAt, scriptOf, walkCall } from "@/app/corporate-v2/modules/cyber-m7/logic";

/* The story faults from the release test of 16 December 2026. */

describe("Module 4: a source 'described in your prompt' is described in the prompt", () => {
  const WANT: Record<string, RegExp> = { general: /current facilities contract/i, finance: /current facilities contract/i, hr: /role/i, legal: /previous draft/i };
  for (const [track, block] of Object.entries(MODULE_4.tracks)) {
    it(track, () => {
      const p = practisesOf(block!).find((x) => x.kind === "inspect") as InspectPractise;
      const fromPrompt = p.sources.filter((s) => /prompt/i.test(s.label));
      expect(fromPrompt.length).toBeGreaterThan(0);
      for (const s of fromPrompt) expect(s.real).toBe(true);
      expect(p.summaryPrompt).toMatch(WANT[track]);
      /* the reply that lists the sources names the same thing */
      expect(p.sourcesReply).toMatch(/prompt/i);
    });
  }
});

describe("Module 7's call: what you are told matches what happened", () => {
  const call = (practisesOf(MODULE_7.tracks.general!).find((x) => x.kind === "calls") as CallsPractise).calls[0];

  it("hanging up with the red button gives no caller reply after you, and the feedback names no push you did not hear", () => {
    call.turns.forEach((turn, ti) => {
      const h = hangUpAt(call, ti)!;
      expect(redButtonAt(call, ti)).toBe(h);
      const o = turn.options[h];
      expect(o.reply).toBeUndefined();
      expect(o.then ?? "").not.toMatch(/\banyway\b/i);
      expect(o.why).not.toMatch(/push not to ring back/i);
    });
  });

  it("every ending's words only refer to what was said on that path", () => {
    /* every route through the call, and its captions */
    const routes: number[][] = [];
    call.turns[0].options.forEach((o, i) => {
      if (o.next === undefined) routes.push([i]);
      else call.turns[o.next].options.forEach((_, j) => routes.push([i, j]));
    });
    for (const r of routes) {
      const walk = walkCall(call, r);
      expect(walk.ended).toBe(true);
      const said = scriptOf(call, walk).lines.map((l) => l.text).join(" ");
      const last = [...walk.steps].reverse().find((s) => s.pick)!.pick!;
      /* "ready answer" only after the caller gave one */
      if (/ready answer/i.test(last.why)) expect(said).toMatch(/I rang them this morning/);
      if (/threat/i.test(last.why)) expect(said).toMatch(/on you|stop the contract/);
    }
  });
});

describe("Module 7's minutes: the taskbar shows the story's day", () => {
  const spot = practisesOf(MODULE_7.tracks.general!).find((x) => x.kind === "spot") as SpotPractise;

  it("sets a clock of the same shape as a check run's phone clock, after the meeting", () => {
    expect(spot.clock).toMatch(CLOCK_SHAPE);
    const { minutes } = meetingOf(spot.material!.kind);
    expect(spot.clock! > `09:${String(minutes).padStart(2, "0")}`).toBe(true);
  });

  it("dates the taskbar on the meeting's day, not today", () => {
    const wed = new Date(2026, 11, 16, 14, 3);
    const bar = spotTaskbar(spot, wed);
    expect(bar).toEqual({ time: spot.clock, date: meetingDate("Thursday", wed) });
    expect(bar.date).toBe("10/12/2026");
  });

  it("keeps the real time and date without a clock, and shows nothing before mount", () => {
    const now = new Date(2026, 11, 16, 14, 3);
    expect(spotTaskbar({}, now)).toEqual({ time: "14:03", date: "16/12/2026" });
    expect(spotTaskbar({ clock: "25:00" }, now)).toEqual({ time: "14:03", date: "16/12/2026" });
    expect(spotTaskbar(spot, null)).toEqual({ time: spot.clock, date: "" });
  });
});

describe("the practice company is said to be yours", () => {
  it("is said plainly where an account's name decides what may go in", () => {
    const sort = practisesOf(MODULE_1.tracks.general!).find((x) => x.kind === "sort")!;
    const reframe = practisesOf(MODULE_3.tracks.general!).find((x) => x.kind === "reframe")!;
    const approvals = practisesOf(MODULE_6.tracks.general!).find((x) => x.kind === "approvals")!;
    const spot = practisesOf(MODULE_7.tracks.general!).find((x) => x.kind === "spot")!;
    for (const line of [sort.task, reframe.task, (approvals as { scene?: string }).scene ?? "", spot.task]) {
      expect(line).toContain("In this practice you work at {{firm.name}}");
    }
  });
});
