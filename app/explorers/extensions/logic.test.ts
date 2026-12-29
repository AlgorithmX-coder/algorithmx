import { describe, expect, it } from "vitest";
import { EXPLORERS_EXTENSIONS } from "./index";
import { fileMessage, findStage, freshSnap, hasTwoPartEnding, inboxStage, isExtSnapFor, nextToSort, openingStep, ownerOf, reflectOrder, snapLabel, splitOwner, spotCount, spotDocDone, spotTap, stageNo } from "./logic";
import type { ExplorersExtension, ResponseStage, SortStage, SpotStage, VerdictStage } from "./types";
import { callReason, callRight, callWrong, feedbackLines, inboxWrong, screenClip, sortRight, sortWrong, spotDocDoneLine, spotLine, verdictRight } from "./voice";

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

describe("what WREN says on an answer", () => {
  const msgs = inboxStage(ext).messages;
  const scary = msgs.find((m) => m.real && m.feeling === "fear")!;
  const calmFake = msgs.find((m) => !m.real && m.feeling === "calm")!;
  it("says which half of a filing was wrong, with one clip per kind of hint", () => {
    const both = inboxWrong(ext, scary, { feelingWrong: true, verdictWrong: true });
    expect(both.text).toMatch(/^Look at the feeling again\. Something in this message is pushing you/);
    expect(both.text).toMatch(/Check the address, and read its last two chunks\.$/);
    expect(inboxWrong(ext, calmFake, { feelingWrong: true, verdictWrong: false }).text).toMatch(/You got real or fake right\.$/);
    const addr = inboxWrong(ext, scary, { feelingWrong: false, verdictWrong: true });
    expect(addr.text).toMatch(/^You got the feeling right\./);
    // the same hint for every message is the same clip
    expect(inboxWrong(ext, calmFake, { feelingWrong: false, verdictWrong: true })).toEqual(addr);
    expect(both.voice).toBe("/audio/wren/m01-ext-s1-hint-both-urgent.mp3");
  });
  it("confirms question 1 without the reason", () => {
    const st = ext.stages[1];
    if (st.kind !== "forensics") throw new Error("stage 2 is forensics");
    const glued = st.items.find((i) => i.id === "glued")!;
    const real = st.items.find((i) => i.id === "pathlookalike")!;
    expect(verdictRight(ext, glued)).toEqual({ text: "Right. It's a disguise. Now, why?", voice: "/audio/wren/m01-ext-s2-yes-disguise.mp3" });
    expect(verdictRight(ext, real)).toEqual({ text: "Right. It really is GameHub. Now, why?", voice: "/audio/wren/m01-ext-s2-yes-gamehub.mp3" });
  });
});

describe("the save", () => {
  it("starts on stage 1 with every order shuffled once and kept, the debrief's as written", () => {
    const s = freshSnap(ext);
    expect(s.step).toBe("s1");
    expect(valid(s)).toBe(true);
    expect([...s.inbox!.order].sort()).toEqual(inboxStage(ext).messages.map((_, i) => i));
    expect(s.reflect.orders).toHaveLength(5);
    // never shuffled, so the right answer sits where the content puts it (UAT 2026-12-28)
    for (let run = 0; run < 20; run++) for (const o of freshSnap(ext).reflect.orders) expect(o).toEqual([0, 1, 2, 3]);
    expect(reflectOrder(4)).toEqual([0, 1, 2, 3]);
  });

  it("still carries on from a save made when the debrief was shuffled", () => {
    const s = freshSnap(ext);
    const old = { ...s, step: "reflect", reflect: { orders: s.reflect.orders.map(() => [3, 1, 0, 2]), idx: 2, solved: false } };
    expect(valid(old)).toBe(true);
  });

  it("comes back from the account exactly as saved (carry on never reshuffles)", () => {
    const s = freshSnap(ext);
    s.step = "reflect";
    s.reflect.idx = 3;
    const back = JSON.parse(JSON.stringify(s));
    expect(valid(back)).toBe(true);
    expect(back.reflect.orders).toEqual(s.reflect.orders);
    expect(back.inbox.order).toEqual(s.inbox!.order);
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
    expect(snapLabel(ext, { ...s, step: "s2", forensics: { ...s.forensics!, idx: 2 } })).toBe("Stage 2, address forensics (address 3 of 6)");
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

/* ---------------------------------------------------------- the stage library */


const SPOT: SpotStage = {
  kind: "spot", id: "spot", title: "Pick it apart", minutes: 4, instruction: "Tap the giveaways.", voice: "/audio/wren/m99-ext-s1.mp3",
  docs: [
    { id: "post", app: "POST", from: "someone", ask: "Tap the bait.", tellLabel: "Bait", fineLabel: "Normal", done: "Post done.", lines: [
      { id: "a", text: "A", tell: true, why: "A is bait." },
      { id: "b", text: "B", why: "B is normal." },
      { id: "c", text: "C", tell: true, why: "C is bait." },
    ] },
    { id: "form", app: "FORM", from: "someone", ask: "Tap the boxes.", tellLabel: "Black it out", fineLabel: "Harmless", lines: [
      { id: "d", text: "D", tell: true, why: "D is risky." },
      { id: "e", text: "E", why: "E is fine." },
    ] },
  ],
  solved: "All found.",
};
const SORT: SortStage = {
  kind: "sort", id: "sort", title: "Sort it", minutes: 4, instruction: "Sort them.", voice: "/audio/wren/m99-ext-s2.mp3", noun: "cards",
  bins: [{ id: "in", label: "In", hint: "part of it" }, { id: "out", label: "Out", hint: "not part of it" }],
  items: [
    { id: "x", text: "X", bin: "in", why: "X is in.", hint: "Look again at X." },
    { id: "y", text: "Y", bin: "out", why: "Y is out.", hint: "Look again at Y." },
    { id: "z", text: "Z", bin: "in", why: "Z is in.", hint: "Look again at Z." },
  ],
  solved: "Sorted.",
};
const VERDICT: VerdictStage = {
  kind: "verdict", id: "verdict", title: "Make the call", minutes: 4, instruction: "Call it.", voice: "/audio/wren/m99-ext-s3.mp3", noun: "duel",
  ask: "Which holds longer?", right: "Right. Now, why?",
  items: [
    { id: "d1", choices: [{ text: "one" }, { text: "two", correct: true }], hint: "Think about length.", reasons: [
      { text: "r1", why: "No." }, { text: "r2", correct: true, why: "Yes." }, { text: "r3", why: "No." }, { text: "r4", why: "No." },
    ] },
    { id: "d2", choices: [{ text: "three", correct: true }, { text: "four" }], hint: "Think about the list.", reasons: [
      { text: "r1", correct: true, why: "Yes." }, { text: "r2", why: "No." }, { text: "r3", why: "No." }, { text: "r4", why: "No." },
    ] },
  ],
  solved: "Both settled.",
};
const LIB: ExplorersExtension = { ...ext, caseNo: 99, caseId: "explorers-m99", stages: [SPOT, SORT, VERDICT] };

describe("the stage library: any kind in any place", () => {
  it("finds each stage by kind and knows its place", () => {
    expect(stageNo(LIB, "spot")).toBe(1);
    expect(stageNo(LIB, "verdict")).toBe(3);
    expect(findStage(LIB, "inbox")).toBeNull();
    expect(stageNo(ext, "inbox")).toBe(1);
    expect(stageNo(ext, "response")).toBe(3);
  });
  it("saves only the stages the extension has, and refuses a save from another shape", () => {
    const s = freshSnap(LIB);
    expect(s.spot).toEqual({ doc: 0, tapped: [] });
    expect(s.sort?.placed).toEqual([]);
    expect([...(s.sort?.order ?? [])].sort()).toEqual([0, 1, 2]);
    expect(s.verdict).toEqual({ idx: 0, call: false });
    expect(s.inbox).toBeUndefined();
    expect(isExtSnapFor(LIB)(s)).toBe(true);
    expect(isExtSnapFor(LIB)({ ...s, spot: { doc: 2, tapped: [] } })).toBe(false);
    expect(isExtSnapFor(LIB)({ ...s, spot: { doc: 0, tapped: ["nope"] } })).toBe(false);
    expect(isExtSnapFor(LIB)({ ...s, sort: { order: [0, 1], placed: [] } })).toBe(false);
    expect(isExtSnapFor(LIB)({ ...s, verdict: { idx: 2, call: false } })).toBe(false);
    expect(isExtSnapFor(LIB)({ ...s, verdict: undefined })).toBe(false);
    // a Case 001 save is not a save of this extension, and the other way round
    expect(isExtSnapFor(ext)({ ...s, caseNo: 1 })).toBe(false);
  });
  it("still opens a Case 001 save made before the library existed", () => {
    const old = { v: 1, kind: "ext", caseNo: 1, step: "s2", inbox: { order: [5, 4, 3, 2, 1, 0], filed: ["gems"] }, forensics: { order: [0, 1, 2, 3, 4, 5], idx: 1, verdict: true, reasonOrders: [[0, 1, 2, 3], [3, 2, 1, 0], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]] }, response: { idx: 0, orders: [[0, 1, 2, 3], [1, 0, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]] }, reflect: { orders: [[0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3], [0, 1, 2, 3]], idx: 0, solved: false } };
    expect(valid(old)).toBe(true);
  });
  it("keeps Case 001's options shuffled, and a new response as written", () => {
    const shuffled = Array.from({ length: 30 }, () => freshSnap(ext).response!.orders.map((o) => o.join("")).join("|"));
    expect(new Set(shuffled).size).toBeGreaterThan(1);
    const asWritten: ExplorersExtension = { ...ext, stages: [ext.stages[0], ext.stages[1], { ...(ext.stages[2] as ResponseStage), shuffle: undefined }] };
    for (const o of freshSnap(asWritten).response!.orders) expect(o).toEqual([0, 1, 2, 3]);
  });
  it("labels the place for the welcome-back screen whatever the kind", () => {
    const s = freshSnap(LIB);
    expect(snapLabel(LIB, s)).toBe("Stage 1, pick it apart (part 1 of 2)");
    expect(snapLabel(LIB, { ...s, step: "s2", sort: { ...s.sort!, placed: ["x"] } })).toBe("Stage 2, sort it (1 of 3 sorted)");
    expect(snapLabel(LIB, { ...s, step: "s3", verdict: { idx: 1, call: false } })).toBe("Stage 3, make the call (duel 2 of 2)");
  });
  it("names a stage's clips for its place", () => {
    expect(spotLine(LIB, SPOT.docs[0].lines[0]).voice).toBe("/audio/wren/m99-ext-s1-a.mp3");
    expect(sortRight(LIB, SORT.items[0]).voice).toBe("/audio/wren/m99-ext-s2-x.mp3");
    expect(sortWrong(LIB, SORT.items[0]).voice).toBe("/audio/wren/m99-ext-s2-x-hint.mp3");
    expect(callRight(LIB).voice).toBe("/audio/wren/m99-ext-s3-yes.mp3");
    expect(callWrong(LIB, VERDICT.items[1])).toEqual({ text: "Think about the list.", voice: "/audio/wren/m99-ext-s3-d2-no.mp3" });
    expect(callReason(LIB, VERDICT.items[0], 1)).toEqual({ text: "Yes.", voice: "/audio/wren/m99-ext-s3-d1-2.mp3" });
    // Case 001 keeps the names it was recorded with
    expect(feedbackLines(ext).map((l) => l.voice)).toContain("/audio/wren/m01-ext-s3-tell-1.mp3");
  });
});

describe("spot: tap the giveaways", () => {
  it("counts what is found, and finishes a document only when every giveaway is found", () => {
    let t: string[] = [];
    expect(spotCount(SPOT, 0, t)).toEqual({ found: 0, of: 2 });
    let r = spotTap(SPOT, 0, t, "b"); // an ordinary line tapped by mistake
    expect(r).toMatchObject({ tell: false, docDone: false, stageDone: false });
    t = r.tapped;
    r = spotTap(SPOT, 0, t, "a");
    expect(r.tell).toBe(true);
    t = r.tapped;
    expect(spotCount(SPOT, 0, t)).toEqual({ found: 1, of: 2 });
    r = spotTap(SPOT, 0, t, "c");
    expect(r).toMatchObject({ docDone: true, stageDone: false });
    expect(spotDocDone(SPOT, 0, r.tapped)).toBe(true);
    // tapping again changes nothing
    expect(spotTap(SPOT, 0, r.tapped, "c").tapped).toEqual(r.tapped);
    expect(spotTap(SPOT, 1, r.tapped, "d")).toMatchObject({ docDone: true, stageDone: true });
  });
  it("closes a document with its own line, and the last with the stage's", () => {
    expect(spotDocDoneLine(LIB, 0)).toEqual({ text: "Post done.", voice: "/audio/wren/m99-ext-s1-post-done.mp3" });
    expect(spotDocDoneLine(LIB, 1)).toEqual({ text: "All found.", voice: "/audio/wren/m99-ext-s1-solved.mp3" });
  });
});

describe("sort: one pile each", () => {
  it("brings up the next unsorted item in the saved order", () => {
    expect(nextToSort(SORT, [2, 0, 1], [])?.id).toBe("z");
    expect(nextToSort(SORT, [2, 0, 1], ["z"])?.id).toBe("x");
    expect(nextToSort(SORT, [2, 0, 1], ["z", "x", "y"])).toBeNull();
  });
});

describe("the clip each screen opens with", () => {
  it("says the closing line as a run ends, and stays quiet when a finished extension is reopened (UAT 2026-12-29)", () => {
    expect(screenClip(ext, "done", 0, false)).toBe(ext.debrief.voice);
    expect(screenClip(ext, "done", 0, true)).toBeNull();
  });
  it("says the briefing, each stage's instruction and the debrief question being asked", () => {
    expect(screenClip(ext, "brief", 0, true)).toBe(ext.briefing.voice);
    expect(screenClip(ext, "s2", 0, false)).toBe(ext.stages[1].voice);
    expect(screenClip(ext, "reflect", 3, false)).toBe("/audio/wren/m01-ext-q4.mp3");
  });
});
