import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { moduleBeats, stageBar, stageSummary, STAGE_KIND } from "./stages";
import StageBar from "./StageBar";

const FULL = { industry: {}, Consolidation: () => null, Capstone: () => null };
const BARE = {};

describe("moduleBeats", () => {
  it("runs all nine stages when the module has an industry intro, drills and a challenge", () => {
    expect(moduleBeats(FULL)).toEqual(["intro", "brief", "lesson", "authorize", "act", "drills", "challenge", "defend", "report"]);
  });

  it("leaves out the stages a module does not have", () => {
    expect(moduleBeats(BARE)).toEqual(["brief", "lesson", "authorize", "act", "defend", "report"]);
    expect(moduleBeats({ industry: {}, Capstone: () => null })).toEqual(["intro", "brief", "lesson", "authorize", "act", "challenge", "defend", "report"]);
  });
});

describe("stageBar", () => {
  it("marks earlier stages done, this one current, later ones to do", () => {
    const m = stageBar(moduleBeats(FULL), "lesson");
    expect(m.stages.map((s) => `${s.label}:${s.state}`)).toEqual([
      "Industry:done", "Brief:done", "Lesson:current", "Scope:todo", "Capture:todo", "Drills:todo", "Challenge:todo", "Defend:todo", "Report:todo",
    ]);
    expect(m.position).toBe(3);
    expect(m.total).toBe(9);
    expect(m.current?.id).toBe("lesson");
  });

  it("counts only the stages this module has", () => {
    const m = stageBar(moduleBeats(BARE), "act");
    expect(m.position).toBe(4);
    expect(m.total).toBe(6);
    expect(stageSummary(m)).toBe("Stage 4 of 6 · Capture · Hands-on");
  });

  it("groups the stages into learn, hands-on and the wrap-up", () => {
    expect(stageBar(moduleBeats(FULL), "brief").groups).toEqual([
      { kind: "learn", start: 0, span: 4 },
      { kind: "hands-on", start: 4, span: 4 },
      { kind: "wrap-up", start: 8, span: 1 },
    ]);
    expect(stageBar(moduleBeats(BARE), "brief").groups).toEqual([
      { kind: "learn", start: 0, span: 3 },
      { kind: "hands-on", start: 3, span: 2 },
      { kind: "wrap-up", start: 5, span: 1 },
    ]);
  });

  it("says the report is the last stage, with no kind", () => {
    expect(stageSummary(stageBar(moduleBeats(FULL), "report"))).toBe("Stage 9 of 9 · Report");
    expect(stageSummary(stageBar(moduleBeats(FULL), "intro"))).toBe("Stage 1 of 9 · Industry · Learn");
  });

  it("marks nothing current for a phase the module does not run", () => {
    const m = stageBar(moduleBeats(BARE), "drills");
    expect(m.current).toBeNull();
    expect(m.stages.every((s) => s.state === "todo")).toBe(true);
    expect(stageSummary(m)).toBe("6 stages");
  });

  it("puts the learning stages first and the hands-on ones after", () => {
    expect(STAGE_KIND).toMatchObject({ intro: "learn", brief: "learn", lesson: "learn", authorize: "learn", act: "hands-on", drills: "hands-on", challenge: "hands-on", defend: "hands-on", report: "wrap-up" });
  });
});

describe("<StageBar>", () => {
  const html = renderToStaticMarkup(createElement(StageBar, { model: stageBar(moduleBeats(FULL), "authorize"), accent: "#8B7BFF", ink: "#dce2ee", soft: "#a8b2cc", font: "monospace" }));

  it("is a named ordered list with the current stage marked as the step", () => {
    expect(html).toContain('<ol class="co-stg-list" aria-label="Module stages">');
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toMatch(/data-state="current" aria-current="step"><span class="co-stg-seg" aria-hidden="true"><\/span><span class="co-stg-name">Scope<span class="co-stg-sr">, learn<\/span>/);
    expect(html.match(/<li /g)).toHaveLength(9);
  });

  it("ticks done stages and tells a screen reader", () => {
    expect(html).toMatch(/data-state="done"><span class="co-stg-seg" aria-hidden="true"><\/span><span class="co-stg-name"><span class="co-stg-tick" aria-hidden="true">✓ <\/span>Brief<span class="co-stg-sr">, learn, done<\/span>/);
  });

  it("has no links or buttons: it only shows progress", () => {
    expect(html).not.toMatch(/<a |<button/);
  });

  it("captions the learn and hands-on groups, and the phone summary", () => {
    expect(html).toContain(">Learn</span>");
    expect(html).toContain(">Hands-on</span>");
    expect(html).not.toContain(">Wrap-up</span>");
    expect(html).toContain("Stage 4 of 9 · Scope · Learn");
  });
});
