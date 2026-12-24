import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { DEMO_START, TerminalBlock, canDemo, nextDemoStep, type DemoState } from "./TerminalPanel";
import { TYPE_MS } from "./motion";
import type { LessonManifest, TerminalSession } from "./types";

/* "Watch it run": a terminal panel with checked output can replay itself,
 * each command typed out after the $, then its output. */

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
    expect(withOut.map((x) => x.id)).toEqual(["m22t1 c2", "m22t1 c3", "m22t2 c1", "m22t2 c2", "m22t4 c2"]);
    for (const x of withOut) {
      expect(x.path).toContain("module22");
      expect(renderToStaticMarkup(<TerminalBlock session={x.s} />)).toContain("Watch it run");
    }
    for (const x of sessions.filter((y) => !canDemo(y.s))) {
      expect(renderToStaticMarkup(<TerminalBlock session={x.s} />)).not.toContain("Watch it run");
    }
  });

  it("starts in the normal state, with a Copy button per command", () => {
    const s = sessions.find((x) => x.id === "m22t1 c2")!.s;
    const html = renderToStaticMarkup(<TerminalBlock session={s} />);
    expect(html).toContain('data-demo="static"');
    expect(html.match(/Copy the command:/g)?.length).toBe(s.lines.length);
  });
});
