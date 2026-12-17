import { describe, expect, it } from "vitest";
import { FIRM, LEARNER, MSGS, byApp, isDone, learnerOf, outcome, score, summaryLine, type Picks } from "./data";

describe("corporate v2 inbox data", () => {
  it("routes the eight messages to their real apps: Outlook 4, Teams 2, Phone 2", () => {
    expect(MSGS).toHaveLength(8);
    expect(byApp("outlook")).toHaveLength(4);
    expect(byApp("teams")).toHaveLength(2);
    expect(byApp("phone")).toHaveLength(2);
  });

  it("fills the firm into the manifest wording and marks five phishes", () => {
    expect(MSGS[0].from).toBe("Marlow Fenwick LLP HR");
    expect(MSGS.some((m) => m.from.includes("{{"))).toBe(false);
    expect(MSGS.filter((m) => m.phish).map((m) => m.i)).toEqual([0, 2, 3, 5, 6]);
  });

  it("gives each message the address its app shows", () => {
    expect(MSGS[0].address).toBe("hr-notices@staff-benefits-portal.example");
    expect(MSGS[1].address).toBe("leah.brennan@marlowfenwick.example");
    expect(MSGS[2].address).toBe("07700 900417");
    expect(MSGS[2].saved).toBe(false);
    expect(MSGS[5].address).toBe("helpdesk@helpdesk-support365.example");
    expect(MSGS[7].address).toBe("07700 900182");
    expect(MSGS[7].saved).toBe(true);
  });

  it("needs a tell on every phish before a message counts as done", () => {
    expect(isDone(MSGS[0], { call: "phish" })).toBe(false);
    expect(isDone(MSGS[0], { call: "phish", tell: "sender" })).toBe(true);
    expect(isDone(MSGS[1], { call: "fine" })).toBe(true);
  });

  it("words each verdict as the live player does", () => {
    expect(outcome(MSGS[1], { call: "fine" })?.title).toBe("Right, this one is genuine.");
    expect(outcome(MSGS[1], { call: "phish" })?.title).toBe("This one is genuine. Flagging it cost nothing.");
    expect(outcome(MSGS[0], { call: "phish" })).toBeNull();
    expect(outcome(MSGS[0], { call: "phish", tell: "link" })?.title).toBe("Correct.");
    expect(outcome(MSGS[0], { call: "fine", tell: "sender" })?.title).toBe("Right tell, though it got past you first.");
    expect(outcome(MSGS[0], { call: "phish", tell: "share" })?.title).toBe("Not quite. The main tell: Real sender is wrong.");
  });

  it("scores a full run with one wrong call each way", () => {
    const picks: Picks = {
      0: { call: "phish", tell: "sender" },
      1: { call: "phish" },
      2: { call: "phish", tell: "lookalike" },
      3: { call: "fine", tell: "share" },
      4: { call: "fine" },
      5: { call: "phish", tell: "process" },
      6: { call: "phish", tell: "lookalike" },
      7: { call: "fine" },
    };
    const s = score(picks);
    expect(s.done).toBe(true);
    expect(s.caught).toBe(4);
    expect(s.flaggedGenuine).toBe(1);
    expect(s.rightCalls).toBe(6);
    expect(summaryLine(s)).toBe("All 8 sorted. You caught 4 of 5 phishes and flagged 1 genuine message, which is fine.");
  });
});

/* Module 2 addressed every email to Hannah. The inbox now draws the
 * learner the player names, as Module 1 does. */
describe("the learner the inbox draws", () => {
  it("is the player's learner, with an address made from the name", () => {
    expect(learnerOf("Sam")).toEqual({ name: "Sam", address: `sam@${FIRM.domain}` });
    expect(learnerOf("Mary-Jane").address).toBe(`maryjane@${FIRM.domain}`);
  });
  it("falls back to me@ when the name has no letters, and to the showpiece learner without a name", () => {
    expect(learnerOf("7").address).toBe(`me@${FIRM.domain}`);
    expect(learnerOf()).toBe(LEARNER);
  });
});
