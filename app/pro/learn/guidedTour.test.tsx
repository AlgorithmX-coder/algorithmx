import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import GuidedTour, { placeCard, tourAutoStarts, tourSeenKey, type TourStep } from "./GuidedTour";
import { HOME_TOUR, TOPIC_TOUR } from "./tours";

/* The first-visit tours: the course home (5 steps) and inside a topic (4). */

describe("first-visit tours", () => {
  it("are short, plain and free of em-dashes", () => {
    expect(HOME_TOUR).toHaveLength(5);
    expect(TOPIC_TOUR).toHaveLength(4);
    for (const s of [...HOME_TOUR, ...TOPIC_TOUR]) {
      expect(s.target.length).toBeGreaterThan(0);
      expect(`${s.title} ${s.body}`).not.toMatch(/\u2014/);
      expect(s.body.length).toBeLessThan(200);
    }
  });

  it("show a step count, Skip tour and Next, and no Back on the first card", () => {
    const steps: TourStep[] = [{ target: ["#a"], title: "One", body: "First." }, { target: ["#b"], title: "Two", body: "Second." }];
    const out = renderToStaticMarkup(<GuidedTour steps={steps} label="Tour" onClose={() => {}} />);
    expect(out).toContain("Step 1 of 2");
    expect(out).toContain("Skip tour");
    expect(out).toContain(">Next<");
    expect(out).not.toContain(">Back<");
    expect(out).toContain('role="dialog"');
    expect(out).toContain('aria-modal="true"');
  });

  it("are remembered per account", () => {
    expect(tourSeenKey("home", "abc")).toBe("pro:tour:home:abc");
    expect(tourSeenKey("home", "abc")).not.toBe(tourSeenKey("home", "xyz"));
  });

  it("start by themselves only for a learner they are meant for, once", () => {
    // a new learner, page ready, not seen on this device
    expect(tourAutoStarts(false, "acct", true, true)).toBe(true);
    // already seen on this device
    expect(tourAutoStarts(true, "acct", true, true)).toBe(false);
    // a returning learner who has finished a topic (course home passes eligible = false)
    expect(tourAutoStarts(false, "acct", true, false)).toBe(false);
    // not ready yet, or the account is not known
    expect(tourAutoStarts(false, "acct", false, true)).toBe(false);
    expect(tourAutoStarts(false, null, true, true)).toBe(false);
  });

  it("put the card beside its target, never over it when there is room, and always on screen", () => {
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
    expect(placeCard(rail, card, { width: 1440, height: 900 }).side).toBe("right");
    for (let x = 0; x < 390; x += 40) for (let y = 0; y < 844; y += 60) {
      const p = placeCard({ left: x, top: y, width: 40, height: 30 }, card, phone);
      expect(p.left).toBeGreaterThanOrEqual(12);
      expect(p.left + card.width).toBeLessThanOrEqual(390 - 12);
      expect(p.top).toBeGreaterThanOrEqual(12);
      expect(p.top + card.height).toBeLessThanOrEqual(844 - 12);
    }
  });
});
