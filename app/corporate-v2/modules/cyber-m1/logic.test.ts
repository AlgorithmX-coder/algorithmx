import { describe, expect, it } from "vitest";
import type { MomentsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_1 } from "@/app/cyber-awareness/manifests/module1";
import { appOf, captionsOf, dayLabels, domainOf, hintOf, isDone, outcome, previewAfterSubject, splitButton, splitDept, splitFrom, subjectOf, tally, tuesdayOf, type Picks } from "./logic";

const mp = (AWARENESS_MODULE_1.tracks.general ?? Object.values(AWARENESS_MODULE_1.tracks)[0])!.practise as MomentsPractise;

describe("cyber m1 moments", () => {
  it("sends each moment to the app it would arrive in", () => {
    expect(mp.moments.map(appOf)).toEqual(["outlook", "outlook", "teams", "phone", "teams", "outlook", "teams"]);
  });

  it("finishes exactly when the live player enables Continue to Prove", () => {
    const targets = mp.moments.flatMap((m, i) => (m.levers?.length ? [i] : []));
    expect(targets).toEqual([1, 3, 4]);
    const picks: Picks = { 0: { call: "off" }, 1: { call: "off", lever: "fear" }, 3: { call: "fine" } };
    expect(tally(mp, picks).done).toBe(false);
    expect(hintOf(tally(mp, picks))).toBe("1 of 3 found");
    picks[4] = { call: "off" };
    expect(hintOf(tally(mp, picks))).toBe("2 of 3 found. Name each button.");
    picks[3] = { call: "fine", lever: "curiosity" };
    picks[4] = { call: "off", lever: "helpfulness" };
    const t = tally(mp, picks);
    expect(t.done).toBe(true);
    expect(hintOf(t)).toBe("All 3 found. 1 false alarm, which is fine.");
  });

  it("marks with the live player's words", () => {
    const [lift, phish, , call] = mp.moments;
    expect(outcome(lift, { call: "off" })).toMatchObject({ title: "Nothing to flag here." });
    expect(outcome(phish, { call: "off" })).toBeNull();
    expect(outcome(phish, { call: "off", lever: "urgency" })).toMatchObject({ tone: "ok", title: "Correct." });
    expect(outcome(phish, { call: "off", lever: "curiosity" })).toMatchObject({ tone: "warn", title: "Not quite." });
    expect(outcome(call, { call: "fine" })).toMatchObject({ tone: "crit", title: "Not quite.", why: false });
    expect(isDone(call, { call: "fine" })).toBe(false);
    expect(isDone(lift, { call: "fine" })).toBe(true);
  });

  it("draws what the apps need from the manifest's own words", () => {
    expect(splitFrom(mp.moments[1].from)).toEqual({ name: "Microsoft 365 Security", address: "alerts@m365-account-review.com" });
    expect(splitButton(mp.moments[1].text).button).toBe("Confirm now");
    expect(subjectOf(mp.moments[1].text)).toBe("Unusual sign-in detected on your account");
    expect(subjectOf(mp.moments[0].text)).toBe("The second-floor lift is out of service until Thursday");
    const subj = subjectOf(mp.moments[0].text);
    expect(previewAfterSubject(subj, mp.moments[0].text)).toBe("Please use the stairs or the lift by reception.");
    expect(splitDept("Dan Okafor, Sales")).toEqual({ name: "Dan Okafor", dept: "Sales" });
    expect(domainOf("Marlow Fenwick LLP")).toBe("marlowfenwick.example");
    const caps = captionsOf(mp.moments[3].text);
    expect(caps[0]).toBe("Hi, it's Jamie on the service desk.");
    expect(caps[caps.length - 1]).toBe("Ten seconds.");
    expect(caps.join(" ")).not.toMatch(/"/);
  });

  it("sets the morning on a Tuesday, written the UK way", () => {
    const d = tuesdayOf(new Date(2026, 11, 4));
    expect(d.getDay()).toBe(2);
    expect(dayLabels(d)).toEqual({ short: "Tue 01/12/2026", numeric: "01/12/2026", long: "Tuesday 1 December" });
    expect(tuesdayOf(new Date(2026, 11, 1)).getDate()).toBe(1);
  });
});
