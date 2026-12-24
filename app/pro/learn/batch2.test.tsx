import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { DEMO_START, TerminalBlock, canDemo, nextDemoStep, type DemoState } from "./TerminalPanel";
import { StuckPanel, type StuckStep } from "./StuckHelp";
import { DEFENCE_ORDER_STUCK } from "./conceptLabs";
import GuidedTour, { placeCard, tourSeenKey, type TourStep } from "./GuidedTour";
import { HOME_TOUR, TOPIC_TOUR } from "./tours";
import { TYPE_MS } from "./motion";
import type { LessonManifest, TerminalSession } from "./types";

/* Cyber Pro batch 2 (mock-up): typed terminal demos, the Stuck? control and
 * the first-visit tours. */

const lessons = import.meta.glob("../lessons/*/index.ts", { eager: true, import: "default" }) as unknown as Record<string, { topics: LessonManifest[] }>;
const sessions = Object.entries(lessons).flatMap(([path, week]) =>
  week.topics.flatMap((t) => t.learn.flatMap((c, ci) => (c.terminal ? [{ path, id: `${t.id} c${ci + 1}`, s: c.terminal }] : []))));

describe("typed terminal demo", () => {
  const session: TerminalSession = { lines: [{ cmd: "pwd", out: ["/home/analyst"] }, { cmd: "id" }] };

  it("types each command a character at a time, then shows its output, then moves on", () => {
    const frames: DemoState[] = [];
    const waits: number[] = [];
    let s = DEMO_START;
    for (let guard = 0; guard < 100; guard++) {
      const step = nextDemoStep(session.lines, s);
      if (!step) break;
      frames.push(step.next);
      waits.push(step.wait);
      s = step.next;
    }
    expect(frames.map((f) => `${f.li}:${f.ch}:${f.out ? 1 : 0}`)).toEqual([
      "0:1:0", "0:2:0", "0:3:0", "0:3:1", "1:0:0",
      "1:1:0", "1:2:0", "1:2:1", "2:0:0",
    ]);
    // a short lead-in before each command, then the typing pace
    expect(waits[0]).toBeGreaterThan(TYPE_MS);
    expect(waits[1]).toBe(TYPE_MS);
    expect(nextDemoStep(session.lines, s)).toBeNull();
  });

  it("is offered only on panels with checked output, which are all in Module 22", () => {
    const withOut = sessions.filter((x) => canDemo(x.s));
    expect(withOut.length).toBeGreaterThanOrEqual(5);
    for (const x of withOut) expect(x.path).toContain("module22");
    const html = renderToStaticMarkup(<TerminalBlock session={withOut[0].s} />);
    expect(html).toContain("Watch it run");
    const noOut = sessions.find((x) => !canDemo(x.s));
    expect(noOut).toBeDefined();
    expect(renderToStaticMarkup(<TerminalBlock session={noOut!.s} />)).not.toContain("Watch it run");
  });
});

describe("Stuck? control", () => {
  const html = (step: StuckStep) => renderToStaticMarkup(<StuckPanel hints={DEFENCE_ORDER_STUCK} step={step} onMore={() => {}} />);

  it("goes nudge, stronger hint, then the worked answer with a reason", () => {
    expect(html(0)).toContain("Stuck? Get a nudge");
    expect(html(0)).not.toContain("data-hint");
    expect(html(1)).toContain("Hint 1 of 3");
    expect(html(1)).toContain("Give me a stronger hint");
    expect(html(2)).toContain("Hint 2 of 3");
    expect(html(2)).toContain("Show me the answer");
    const done = html(3);
    expect(done).toContain("Hint 3 of 3");
    expect(done).toContain("Why:");
    expect(done).not.toContain("<button");
  });

  it("gives the same order the lab marks as right", () => {
    const src = readFileSync("app/pro/learn/conceptLabs.tsx", "utf8").replace(/\r/g, "");
    const body = src.slice(src.indexOf("export function DefenceOrderLab"), src.indexOf("export const DEFENCE_ORDER_STUCK"));
    const labels = [...body.matchAll(/label: "([^"]+)"/g)].map((m) => m[1]);
    expect(DEFENCE_ORDER_STUCK.answer).toEqual(labels);
  });
});

describe("first-visit tours", () => {
  it("are short, plain and free of em-dashes", () => {
    expect(HOME_TOUR.length).toBeGreaterThanOrEqual(4);
    expect(HOME_TOUR.length).toBeLessThanOrEqual(6);
    expect(TOPIC_TOUR).toHaveLength(4);
    for (const s of [...HOME_TOUR, ...TOPIC_TOUR]) {
      expect(s.target.length).toBeGreaterThan(0);
      expect(`${s.title} ${s.body}`).not.toMatch(/\u2014/);
      expect(s.body.length).toBeLessThan(200);
    }
    for (const t of [DEFENCE_ORDER_STUCK.nudge, DEFENCE_ORDER_STUCK.hint, DEFENCE_ORDER_STUCK.why]) expect(t).not.toMatch(/\u2014/);
  });

  it("show a step count, Skip tour and Next, and no Back on the first card", () => {
    const steps: TourStep[] = [{ target: ["#a"], title: "One", body: "First." }, { target: ["#b"], title: "Two", body: "Second." }];
    const out = renderToStaticMarkup(<GuidedTour steps={steps} label="Tour" onClose={() => {}} />);
    expect(out).toContain("Step 1 of 2");
    expect(out).toContain("Skip tour");
    expect(out).toContain(">Next<");
    expect(out).not.toContain(">Back<");
    expect(out).toContain('role="dialog"');
  });

  it("remembers a tour per account", () => {
    expect(tourSeenKey("home", "abc")).toBe("pro:tour:home:abc");
    expect(tourSeenKey("home", "abc")).not.toBe(tourSeenKey("home", "xyz"));
  });

  it("puts the card beside its target, never over it when there is room, and always on screen", () => {
    const card = { width: 340, height: 170 };
    const phone = { width: 390, height: 844 };
    const overlaps = (t: { left: number; top: number; width: number; height: number }, p: { left: number; top: number }) =>
      p.left < t.left + t.width && p.left + card.width > t.left && p.top < t.top + t.height && p.top + card.height > t.top;
    const top = { left: 300, top: 20, width: 60, height: 36 };
    expect(placeCard(top, card, phone).side).toBe("below");
    const dock = { left: 150, top: 780, width: 230, height: 50 };
    const d = placeCard(dock, card, phone);
    expect(d.side).toBe("above");
    expect(overlaps(dock, d)).toBe(false);
    const rail = { left: 200, top: 10, width: 260, height: 880 };
    const r = placeCard(rail, card, { width: 1440, height: 900 });
    expect(r.side).toBe("right");
    for (let x = 0; x < 390; x += 40) for (let y = 0; y < 844; y += 60) {
      const p = placeCard({ left: x, top: y, width: 40, height: 30 }, card, phone);
      expect(p.left).toBeGreaterThanOrEqual(12);
      expect(p.left + card.width).toBeLessThanOrEqual(390 - 12);
      expect(p.top).toBeGreaterThanOrEqual(12);
      expect(p.top + card.height).toBeLessThanOrEqual(844 - 12);
    }
  });
});
