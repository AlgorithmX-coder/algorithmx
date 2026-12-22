import { describe, expect, it } from "vitest";
import { resolveTrack, type ReportsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_8 } from "@/app/cyber-awareness/manifests/module8";
import { afterOf, channelFor } from "./logic";

/* Module 8, UAT 2026-12-22: "What happens next" starts with how the
 * learner actually reported it. The tester emailed IT on the first
 * incident and was told "You ring {{firm.contact}}". */

const rp = resolveTrack(AWARENESS_MODULE_8, "general").block.practise as ReportsPractise;
const [link, mail, phone, laptop] = rp.incidents;
const routeOf = (inc: typeof link, re: RegExp) => inc.route.findIndex((r) => re.test(r.label));

describe("Module 8 reports: what happens next matches the channel used", () => {
  it("says 'You email' after the email route (the tester's case)", () => {
    const ch = channelFor(link, { route: routeOf(link, /^Email /), details: [] });
    expect(ch).toBe("email");
    const after = afterOf(link, ch);
    expect(after[0]).toEqual({ time: link.after[0].time, text: "You email {{firm.contact}}." });
    expect(after.slice(1)).toEqual(link.after.slice(1));
    expect(after.some((a) => /You ring/.test(a.text))).toBe(false);
  });

  it("keeps the manifest's lines when the report went the model's way", () => {
    expect(afterOf(link, "call")).toBe(link.after);
    expect(afterOf(mail, "call")).toBe(mail.after);
    expect(afterOf(phone, "teams")).toBe(phone.after);
    expect(afterOf(laptop, "call")).toBe(laptop.after);
    /* a route with no channel of its own is reported the model's way */
    expect(afterOf(link, channelFor(link, { route: routeOf(link, /^Reply /), details: [] }))).toBe(link.after);
  });

  it("says 'You ring' when the near miss is rung through instead of sent on Teams", () => {
    expect(afterOf(phone, "call")[0].text).toBe("You ring {{firm.contact}}.");
    expect(afterOf(phone, "call").length).toBe(phone.after.length);
  });

  it("leaves the timeline alone before a channel is known", () => {
    expect(afterOf(link, null)).toBe(link.after);
  });
});
