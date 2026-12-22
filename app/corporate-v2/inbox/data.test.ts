import { describe, expect, it } from "vitest";
import { FIRM, LEARNER, MSGS, byApp, callVerdict, isDone, learnerOf, outcome, score, summaryLine, tellAsk, tellNudge, tellState, toggleTell, type Pick, type Picks } from "./data";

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

  it("needs every tell on a phish before a message counts as done", () => {
    expect(isDone(MSGS[0], { call: "phish" })).toBe(false);
    expect(isDone(MSGS[0], { call: "phish", tells: ["sender"] })).toBe(false);
    expect(isDone(MSGS[0], { call: "phish", tells: ["link", "sender"] })).toBe(true);
    expect(isDone(MSGS[1], { call: "fine" })).toBe(true);
  });

  it("words each verdict as the live player does", () => {
    expect(outcome(MSGS[1], { call: "fine" })?.title).toBe("Right, this one is genuine.");
    expect(outcome(MSGS[1], { call: "phish" })?.title).toBe("This one is genuine. Flagging it cost nothing.");
    expect(outcome(MSGS[0], { call: "phish" })).toBeNull();
    expect(outcome(MSGS[0], { call: "phish", tells: ["sender", "link"] })?.title).toBe("Correct.");
    expect(outcome(MSGS[0], { call: "fine", tells: ["sender", "link"] })?.title).toBe("Right tells, though it got past you first.");
    expect(outcome(MSGS[0], { call: "phish", tells: ["sender", "share"] }), "a wrong set is not an answer yet").toBeNull();
  });

  it("scores a full run with one wrong call each way", () => {
    const picks: Picks = {
      0: { call: "phish", tells: ["sender", "link"] },
      1: { call: "phish" },
      2: { call: "phish", tells: ["lookalike", "sender"], missed: true },
      3: { call: "fine", tells: ["share", "link"] },
      4: { call: "fine" },
      5: { call: "phish", tells: ["sender", "process", "link"] },
      6: { call: "phish", tells: ["lookalike", "process", "link"] },
      7: { call: "fine" },
    };
    const s = score(picks);
    expect(s.done).toBe(true);
    expect(s.caught).toBe(4);
    expect(s.flaggedGenuine).toBe(1);
    expect(s.rightCalls).toBe(6);
    expect(s.tellsRight, "the one with a wrong set on the way is not first time").toBe(4);
    expect(summaryLine(s)).toBe("All 8 sorted. You caught 4 of 5 phishes and flagged 1 genuine message, which is fine.");
  });
});

describe("naming the tells (tester: some phishes have two or three)", () => {
  const hr = MSGS[0];
  const it_ = MSGS[5];
  it("says how many to pick on every phish, and never picks one for the learner", () => {
    for (const m of MSGS.filter((x) => x.phish)) expect(tellAsk(m, { call: "phish" })).toMatch(/^What gave it away\? Pick (two|three)\.$/);
    expect(tellAsk(hr, { call: "fine" })).toBe("Which tells give it away? Pick two.");
    let p: Pick = toggleTell(hr, { call: "fine" }, "sender");
    expect(p.tells).toEqual(["sender"]);
    expect(isDone(hr, p)).toBe(false);
    expect(tellState(hr, p, "link"), "the other right tell is not lit up").toBe("");
    expect(tellNudge(hr, p)).toBe("1 of 2 picked. Pick one more.");
    p = toggleTell(hr, p, "link");
    expect(isDone(hr, p)).toBe(true);
    expect(p.missed).toBeUndefined();
    expect(tellAsk(hr, p)).toBe("The tells");
  });
  it("marks a wrong set, hints without naming the tell, and lets the learner swap", () => {
    let p: Pick = { call: "phish" };
    for (const id of ["sender", "process", "share"]) p = toggleTell(it_, p, id);
    expect(isDone(it_, p)).toBe(false);
    expect(p.missed).toBe(true);
    expect(tellState(it_, p, "share")).toBe("wrong");
    expect(tellState(it_, p, "sender")).toBe("right");
    expect(tellNudge(it_, p)).toBe("2 of 3 right. Swap the one in red for another. Hover over the link or button and see where it really goes.");
    p = toggleTell(it_, p, "link");
    expect(p.tells).toEqual(["sender", "process", "link"]);
    expect(isDone(it_, p)).toBe(true);
    expect(toggleTell(it_, p, "share"), "locked once named").toBe(p);
  });
  it("says a right phishing call is right straight away, as it does for a genuine one", () => {
    expect(callVerdict(hr, { call: "phish" })).toEqual({ tone: "ok", title: "Right, this one is phishing." });
    expect(callVerdict(hr, { call: "fine" })).toEqual({ tone: "crit", title: "This one is phishing." });
    expect(callVerdict(MSGS[1], { call: "fine" })).toBeNull();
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
