import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import * as labs from "./conceptLabs";
import { STUCK_LABS, composeAnswer, composeCaseRight, orderAnswer, orderCorrectCount } from "./conceptLabs";
import { StuckPanel, type StuckStep } from "./StuckHelp";
import type { LessonManifest } from "./types";

/* "Stuck?" on every lab that holds a learner up until it is right: the nine
 * order labs and the compose lab. The worked answer is built from the lab's
 * own answer data, and following it must pass the lab's own marking. */

const lessons = import.meta.glob("../lessons/*/index.ts", { eager: true, import: "default" }) as unknown as Record<string, { topics: LessonManifest[] }>;
const topics = Object.values(lessons).flatMap((w) => w.topics);

const WHERE: Record<keyof typeof STUCK_LABS, string> = {
  DefenceOrderLab: "m1t4",
  JourneyOrderLab: "m2t1",
  DisclosureOrderLab: "m5t4",
  KillChainOrderLab: "m6t3",
  PriorityOrderLab: "m11t4",
  CorrelateLab: "m14t4",
  IrLifecycleLab: "m16t1",
  TimelineOrderLab: "m16t4",
  CertRoadmapLab: "m20t3",
  RiskBuilderLab: "m1t2",
};

describe("Stuck? on the labs that can hold a learner up", () => {
  it("covers every order and compose lab in the course, and nothing else", () => {
    const src = readFileSync("app/pro/learn/conceptLabs.tsx", "utf8");
    const uses = (src.match(/<(OrderGame|ComposeGame) onDidTry=\{onDidTry\}/g) ?? []).length;
    expect(uses).toBe(10);
    expect(Object.keys(STUCK_LABS)).toHaveLength(10);
    for (const [name, where] of Object.entries(WHERE)) {
      const component = (labs as unknown as Record<string, unknown>)[name];
      const users = topics.filter((t) => t.lab.component === component).map((t) => t.id);
      expect(users, name).toEqual([where]);
    }
  });

  it("has a nudge, a stronger hint and a reason for each lab, in plain text", () => {
    for (const [name, { def }] of Object.entries(STUCK_LABS)) {
      const s = def.stuck!;
      for (const t of [s.nudge, s.hint, s.why]) {
        expect(t.length, name).toBeGreaterThan(20);
        expect(t, name).not.toMatch(/\u2014/);
      }
      expect(s.nudge).not.toBe(s.hint);
    }
  });

  it("passes every order lab when the worked answer is followed", () => {
    for (const [name, x] of Object.entries(STUCK_LABS)) {
      if (x.engine !== "order") continue;
      const items = (x.def as typeof labs.DEFENCE_ORDER_LAB).items;
      const answer = orderAnswer(items);
      // the learner reads the answer and arranges the cards to match it
      const order = answer.map((label) => items.findIndex((it) => it.label === label));
      expect(order.every((i) => i >= 0), name).toBe(true);
      expect(orderCorrectCount(order), name).toBe(items.length);
      // and the lab does not start out solved
      expect(orderCorrectCount(items.map((_, i) => items.length - 1 - i)), name).toBeLessThan(items.length);
    }
  });

  it("passes the compose lab when the worked answer is followed", () => {
    const def = STUCK_LABS.RiskBuilderLab.def;
    const lines = composeAnswer(def.cases);
    expect(lines).toHaveLength(def.cases.length);
    lines.forEach((line, i) => {
      const m = /^Threat: (.+)\. Weakness: (.+)\.$/.exec(line);
      expect(m, line).not.toBeNull();
      const pick = { t: m![1], w: m![2] };
      expect(def.threats).toContain(pick.t);
      expect(def.weaknesses).toContain(pick.w);
      expect(composeCaseRight(def.cases[i], pick)).toBe(true);
    });
  });

  it("goes nudge, stronger hint, then the worked answer, with no button left at the end", () => {
    const def = STUCK_LABS.DefenceOrderLab.def;
    const html = (step: StuckStep) => renderToStaticMarkup(<StuckPanel text={def.stuck!} answer={orderAnswer(def.items)} step={step} onMore={() => {}} />);
    expect(html(0)).toContain("Stuck? Get a nudge");
    expect(html(0)).not.toContain("data-hint");
    expect(html(1)).toContain("Hint 1 of 3");
    expect(html(1)).toContain("Give me a stronger hint");
    expect(html(2)).toContain("Hint 2 of 3");
    expect(html(2)).toContain("Show me the answer");
    const done = html(3);
    expect(done).toContain("Hint 3 of 3");
    expect(done).toContain("Firewall at the edge");
    expect(done).toContain("Why:");
    expect(done).not.toContain("<button");
  });
});
