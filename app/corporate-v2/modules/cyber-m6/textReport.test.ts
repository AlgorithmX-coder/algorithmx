import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import type { PaymentsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_6 } from "@/app/cyber-awareness/manifests/module6";
import { arrivesOnPhone, tally } from "./logic";

const block = AWARENESS_MODULE_6.tracks.general!.practise;
const pq = (Array.isArray(block) ? block[0] : block) as PaymentsPractise;

/* UAT 12-22, Module 6 Practise 6: Report Spam, then "Delete and Report
 * Spam" on Laura Benn's text did nothing, and the text was not counted as
 * reported (Outlook's Report on an email was). */
describe("cyber m6 payments: reporting the text as spam", () => {
  it("wires the iPhone's Delete and Report Spam to the Report decision, and takes the text away", () => {
    const s = readFileSync("app/corporate-v2/modules/cyber-m6/Payments.tsx", "utf8");
    expect(s).toMatch(/onReport=\{\(\) => \{\s*setSmsReported\(true\);\s*setPh\(\{ app: "messages", open: null \}\);\s*decide\(smsAt, "report"\);/);
    expect(s).toContain("threads={smsReported ? [] : [{ ...w.sms, unread: !ev.sms }]}");
  });
  it("counts the reported text as decided, and right", () => {
    const smsAt = pq.requests.findIndex(arrivesOnPhone);
    expect(smsAt).toBeGreaterThanOrEqual(0);
    const t = tally(pq, { [smsAt]: "report" });
    expect(t.decided).toBe(1);
    expect(t.rightOn(smsAt)).toBe(true);
    expect(t.stopped).toBeCloseTo(400);
  });
});
