import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { PaymentsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_6 } from "@/app/cyber-awareness/manifests/module6";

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
