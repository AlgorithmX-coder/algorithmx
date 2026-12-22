import { describe, expect, it } from "vitest";
import type { PhonePractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_3 } from "@/app/cyber-awareness/manifests/module3";
import {
  allPicked,
  arrivalsFor,
  authContext,
  coachActions,
  firmDomain,
  isDeskMoment,
  isOwnSignIn,
  isRight,
  learnerAddress,
  matchNumber,
  momentKind,
  promptCount,
  sharedAddress,
  splitSender,
  startsAsleep,
  verdictTitle,
} from "./logic";

const pr = AWARENESS_MODULE_3.tracks.general!.practise;
const pp = (Array.isArray(pr) ? pr.find((p) => p.kind === "phone") : pr) as PhonePractise;
const ev = (time: string) => pp.events.find((e) => e.time === time)!;

describe("the manifest's seven moments", () => {
  it("has seven moments, each with a known kind", () => {
    expect(pp.events).toHaveLength(7);
    expect(pp.events.map(momentKind)).toEqual(["auth", "alert", "auth", "auth", "auth", "auth", "passkey"]);
  });
  it("only the 09:03 prompt is the learner's own sign-in, so only it shows a number", () => {
    expect(pp.events.filter(isOwnSignIn).map((e) => e.time)).toEqual(["09:03"]);
  });
  it("puts the 09:03 sign-in and Sam's Teams message on the laptop", () => {
    expect(pp.events.filter(isDeskMoment).map((e) => e.time)).toEqual(["09:03", "13:30"]);
  });
  it("only 02:14 starts with the phone asleep", () => {
    expect(pp.events.filter(startsAsleep).map((e) => e.time)).toEqual(["02:14"]);
  });
  it("prompt bombing sends five prompts", () => {
    expect(promptCount(ev("10:05"))).toBe(5);
    expect(promptCount(ev("02:14"))).toBe(1);
    expect(promptCount(ev("15:45"))).toBe(0);
  });
});

describe("arrivals", () => {
  it("lands the WhatsApp message on the phone before the prompt", () => {
    expect(arrivalsFor(ev("10:08"), "k").map((a) => `${a.on}:${a.what}`)).toEqual(["phone:whatsapp", "phone:prompt"]);
  });
  it("lands Sam's Teams message on the laptop, then the prompt on the phone", () => {
    expect(arrivalsFor(ev("13:30"), "k").map((a) => `${a.on}:${a.what}`)).toEqual(["desk:teams", "phone:prompt"]);
  });
  it("five prompts in a row at 10:05, each with its own id", () => {
    const a = arrivalsFor(ev("10:05"), "k");
    expect(a).toHaveLength(5);
    expect(new Set(a.map((x) => x.id)).size).toBe(5);
  });
  it("an account alert is one notification; the passkey has none", () => {
    expect(arrivalsFor(ev("07:42"), "k").map((a) => a.what)).toEqual(["alert"]);
    expect(arrivalsFor(ev("15:45"), "k")).toEqual([]);
  });
});

describe("senders and addresses", () => {
  it("splits an unknown WhatsApp sender into name and number", () => {
    expect(splitSender("IT Service Desk, 07700 900631")).toEqual({ name: "IT Service Desk", number: "07700 900631" });
  });
  it("splits a colleague into name and team", () => {
    expect(splitSender("Sam Okoro, Accounts")).toEqual({ name: "Sam Okoro", detail: "Accounts" });
    expect(splitSender("Sam")).toEqual({ name: "Sam" });
  });
  it("makes the inbox showpiece's addresses", () => {
    expect(firmDomain("Marlow Fenwick LLP")).toBe("marlowfenwick.example");
    expect(learnerAddress("Hannah", "Marlow Fenwick LLP")).toBe("hannah@marlowfenwick.example");
    expect(sharedAddress("Marlow Fenwick LLP")).toBe("accounts@marlowfenwick.example");
    expect(firmDomain("your firm")).toBe("yourfirm.example");
  });
});

describe("what Authenticator shows", () => {
  const me = "hannah@x.example";
  const shared = "accounts@x.example";
  it("an attacker's prompt: the learner's account, place unknown, no map", () => {
    expect(authContext(ev("02:14"), me, shared)).toEqual({ account: me, app: "Windows Sign In", location: "Location unknown", map: false });
  });
  it("the learner's own sign-in: Outlook's mailbox, London, with the map", () => {
    expect(authContext(ev("09:03"), me, shared)).toEqual({ account: me, app: "Office 365 Exchange Online", location: "London, England", map: true });
  });
  it("Sam's shared login: the shared account and the supplier portal", () => {
    expect(authContext(ev("13:30"), me, shared)).toEqual({ account: shared, app: "Supplier portal", location: "London, England", map: true });
  });
});

describe("marking, in the live player's words", () => {
  it("right, also right, and wrong", () => {
    expect(verdictTitle(pp, ev("02:14"), "report")).toEqual({ tone: "ok", title: "Correct." });
    expect(verdictTitle(pp, ev("13:30"), "report")).toEqual({ tone: "ok", title: "That works too. Best: Deny." });
    expect(verdictTitle(pp, ev("02:14"), "deny")).toEqual({ tone: "crit", title: "Not quite. Best: Report." });
    expect(verdictTitle(pp, ev("09:03"), "approve")).toEqual({ tone: "ok", title: "Correct." });
  });
  it("counts a moment right only with an accepted pick", () => {
    expect(isRight(ev("13:30"), "deny")).toBe(true);
    expect(isRight(ev("13:30"), "approve")).toBe(false);
    expect(isRight(ev("13:30"), undefined)).toBe(false);
  });
  it("finishes only when every moment has a pick", () => {
    expect(allPicked(pp, { 0: "report", 1: "approve" })).toBe(false);
    expect(allPicked(pp, Object.fromEntries(pp.events.map((_, i) => [i, "deny"])))).toBe(true);
  });
  it("number matching shows two digits", () => {
    expect(matchNumber(() => 0)).toBe("10");
    expect(matchNumber(() => 0.999)).toBe("99");
  });
});

/* Tester, 22 Dec: every prompt offered only "Report it" in the coach, so
 * the right answer was the only answer. Every moment now offers all three. */
describe("the coach's answers", () => {
  it("offers Approve, Deny and Report on every moment, report or not", () => {
    expect(coachActions(pp)).toEqual(["approve", "deny", "report"]);
    for (const e of pp.events) {
      expect(coachActions(pp).length, e.time).toBeGreaterThanOrEqual(3);
      for (const a of e.accept) expect(coachActions(pp), `${e.time}: the right answer is offered`).toContain(a);
      expect(coachActions(pp).some((a) => !e.accept.includes(a)), `${e.time}: a wrong answer is offered too`).toBe(true);
    }
  });
  it("still marks each answer as before", () => {
    expect(verdictTitle(pp, ev("10:08"), "report").title).toBe("Correct.");
    expect(verdictTitle(pp, ev("10:08"), "approve").tone).toBe("crit");
    expect(verdictTitle(pp, ev("10:08"), "deny").tone).toBe("crit");
    expect(verdictTitle(pp, ev("09:03"), "approve").title).toBe("Correct.");
    expect(verdictTitle(pp, ev("09:03"), "report").tone).toBe("crit");
    expect(verdictTitle(pp, ev("13:30"), "report").title).toMatch(/^That works too/);
  });
});
