import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { PaymentsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_6 } from "@/app/cyber-awareness/manifests/module6";
import { startFrom } from "./logic";

const block = AWARENESS_MODULE_6.tracks.general!.practise;
const pq = (Array.isArray(block) ? block[0] : block) as PaymentsPractise;

/* UAT 12-22, Module 6 Practise 4: only Report was a button on requests in
 * the payment run; Pay and Hold had to be done in Ledgerwell. */
describe("cyber m6 payments: the same three decisions on every request", () => {
  it("offers Pay, Hold and Report in the coach for every request, and shows the choice in the run", () => {
    const s = readFileSync("app/corporate-v2/modules/cyber-m6/Payments.tsx", "utf8");
    expect(s).toContain("const coachDecisions = pq.decisions;");
    expect(s).toMatch(/const status = d === "pay" \? \("Approved" as const\) : \("Held" as const\);/);
    expect(s).not.toMatch(/decisions\.filter\(\(d\) => !inRun/);
    expect(pq.decisions.map((d) => d.id)).toEqual(["pay", "hold", "report"]);
  });
});

/* UAT 12-24, Module 6 Practise: pressing Back to the Learn screens wiped
 * the payment decisions already made. The practice hands everything it
 * holds to the player, which keeps it by the practice's index for the life
 * of the page, and starts from it when the learner comes back. */
describe("cyber m6 payments: Back to Learn keeps the decisions", () => {
  const fresh = () => ({ picks: {} as Record<number, string>, focus: null as number | null, ph: { app: "home" } as { app: string } });
  it("starts fresh the first time, and after a page load", () => {
    expect(startFrom(undefined, fresh)).toEqual(fresh());
    expect(startFrom(null, fresh)).toEqual(fresh());
  });
  it("starts from what it handed back: the same decisions and screens", () => {
    const left = { picks: { 0: "pay", 1: "hold", 2: "report" }, focus: 2, ph: { app: "messages" } };
    expect(startFrom(left, fresh)).toEqual(left);
  });
  it("does not pick a call up again: the iPhone is back on its home screen", () => {
    const left = { picks: { 0: "hold" }, focus: 0, ph: { app: "call", number: "01632 960100", connected: true } };
    expect(startFrom(left, fresh)).toEqual({ picks: { 0: "hold" }, focus: 0, ph: { app: "home" } });
  });
  it("seeds every piece of its state from the start, and hands it all back after each change", () => {
    const s = readFileSync("app/corporate-v2/modules/cyber-m6/Payments.tsx", "utf8");
    const states = [...s.matchAll(/const \[(\w+), set\w+\] = useState/g)].map((m) => m[1]);
    expect(states.length).toBeGreaterThan(15);
    for (const k of states) {
      expect(s, k).toMatch(new RegExp(`useState(<[^\\n]*?>)?\\(start\\.${k}\\)`));
      expect(s.match(/keep\?\.\(\{([^}]*)\}/)?.[1], k).toMatch(new RegExp(`\\b${k}\\b`));
    }
  });
  it("is the only practice the player keeps: opted in by its registry entry", () => {
    const reg = readFileSync("app/corporate-v2/player/practice/registry.tsx", "utf8");
    expect(reg.match(/keeps: true/g)).toHaveLength(1);
    expect(reg).toMatch(/payments: \{[^}]*keeps: true \}/);
    const player = readFileSync("app/corporate-v2/player/Player.tsx", "utf8");
    expect(player).toMatch(/if \(entry\.keeps\) \{/);
  });
});
