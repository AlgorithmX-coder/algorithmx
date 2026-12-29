import { describe, expect, it } from "vitest";
import { EXPLORERS_EXTENSIONS } from "./index";
import { fileMessage, freshSnap, hasTwoPartEnding, inboxStage, isExtSnapFor, openingStep, ownerOf, snapLabel, splitOwner } from "./logic";

const ext = EXPLORERS_EXTENSIONS[1];
const valid = isExtSnapFor(ext);

describe("ownerOf: the Case 001 rule", () => {
  it("reads the two chunks before the first single slash", () => {
    expect(ownerOf("account.gamehub.com/login")).toBe("gamehub.com");
    expect(ownerOf("gamehub.com.rewards-login.net")).toBe("rewards-login.net");
    expect(ownerOf("secure-login.net/pixelplay.com")).toBe("secure-login.net");
    expect(ownerOf("gamehub.com/login.gamehub-verify.net")).toBe("gamehub.com");
  });
  it("reads an email address from after the @", () => {
    expect(ownerOf("alerts@mail.gamehub.com")).toBe("gamehub.com");
    expect(ownerOf("help@streamnow.com.member-update.net")).toBe("member-update.net");
  });
  it("flags the two-part endings the rule gets wrong", () => {
    expect(hasTwoPartEnding("shop.example.co.uk/login")).toBe(true);
    expect(hasTwoPartEnding("pixelplay.com/login")).toBe(false);
  });
  it("splits an address around its owner for the highlight", () => {
    expect(splitOwner("login.pixelplay.com.verify.net/account")).toEqual({ before: "login.pixelplay.com.", owner: "verify.net", after: "/account" });
    expect(splitOwner("pixelpaly.com/login")).toEqual({ before: "", owner: "pixelpaly.com", after: "/login" });
  });
});

describe("filing a message in the mixed inbox", () => {
  const msgs = inboxStage(ext).messages;
  const scary = msgs.find((m) => m.real && m.feeling === "fear")!;
  const calmFake = msgs.find((m) => !m.real && m.feeling === "calm")!;
  it("needs both halves right", () => {
    expect(fileMessage(scary, { urgent: true, real: true })).toEqual({ ok: true, feelingWrong: false, verdictWrong: false });
    expect(fileMessage(calmFake, { urgent: false, real: false }).ok).toBe(true);
  });
  it("says which half was wrong", () => {
    // the trap the stage is built on: scary means fake, calm means real
    expect(fileMessage(scary, { urgent: true, real: false })).toEqual({ ok: false, feelingWrong: false, verdictWrong: true });
    expect(fileMessage(calmFake, { urgent: false, real: true })).toEqual({ ok: false, feelingWrong: false, verdictWrong: true });
    expect(fileMessage(calmFake, { urgent: true, real: true })).toEqual({ ok: false, feelingWrong: true, verdictWrong: true });
  });
});

describe("the save", () => {
  it("starts on stage 1 with every order shuffled once and kept", () => {
    const s = freshSnap(ext);
    expect(s.step).toBe("s1");
    expect(valid(s)).toBe(true);
    expect([...s.inbox.order].sort()).toEqual(inboxStage(ext).messages.map((_, i) => i));
    expect(s.reflect.orders).toHaveLength(5);
    for (const o of s.reflect.orders) expect([...o].sort()).toEqual([0, 1, 2, 3]);
  });

  it("comes back from the account exactly as saved (carry on never reshuffles)", () => {
    const s = freshSnap(ext);
    s.step = "reflect";
    s.reflect.idx = 3;
    const back = JSON.parse(JSON.stringify(s));
    expect(valid(back)).toBe(true);
    expect(back.reflect.orders).toEqual(s.reflect.orders);
    expect(back.inbox.order).toEqual(s.inbox.order);
  });

  it("refuses a save that no longer fits the content", () => {
    const s = freshSnap(ext);
    expect(valid({ ...s, caseNo: 2 })).toBe(false);
    expect(valid({ ...s, step: "done" })).toBe(false);
    expect(valid({ ...s, inbox: { ...s.inbox, order: [0, 1] } })).toBe(false);
    expect(valid({ ...s, inbox: { ...s.inbox, filed: ["nope"] } })).toBe(false);
    expect(valid({ ...s, reflect: { ...s.reflect, idx: 5 } })).toBe(false);
    expect(valid({ ...s, reflect: { ...s.reflect, orders: s.reflect.orders.slice(1) } })).toBe(false);
    expect(valid(null)).toBe(false);
    expect(valid({ v: 1, kind: "mission" })).toBe(false);
  });

  it("names the place for the welcome-back screen", () => {
    const s = freshSnap(ext);
    expect(snapLabel(ext, s)).toBe("Stage 1, the mixed inbox (0 of 6 filed)");
    expect(snapLabel(ext, { ...s, step: "s2", forensics: { ...s.forensics, idx: 2 } })).toBe("Stage 2, address forensics (address 3 of 6)");
    expect(snapLabel(ext, { ...s, step: "s3" })).toBe("Stage 3, the response (step 1 of 5)");
    expect(snapLabel(ext, { ...s, step: "reflect", reflect: { ...s.reflect, idx: 4 } })).toBe("The agent debrief (question 5 of 5)");
  });
});

describe("where the player opens (UAT 2026-12-28)", () => {
  it("opens a finished extension on its summary, for any account with the finish on record", () => {
    expect(openingStep(null, true)).toBe("done");
  });
  it("opens an unfinished one on the briefing", () => {
    expect(openingStep(null, false)).toBe("brief");
  });
  it("carries on a saved place first, finished or not", () => {
    const s = { ...freshSnap(ext), step: "s2" as const };
    expect(openingStep(s, true)).toBe("s2");
    expect(openingStep(s, false)).toBe("s2");
  });
});
