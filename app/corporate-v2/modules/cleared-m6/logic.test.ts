import { describe, expect, it } from "vitest";
import { practisesOf, resolveTrack, TRACKS, type ApprovalsPractise } from "@/app/ai-cleared/engine/types";
import { MODULE_6 } from "@/app/ai-cleared/manifests/module6";
import { getModule } from "@/app/ai-cleared/manifests";
import { canPass, cardSteps, firstTry, locked, problemsOf, runState, settled, type Picks } from "./logic";

const run = practisesOf(resolveTrack(MODULE_6, "general").block)[0] as ApprovalsPractise;

describe("Module 6: the approvals practice", () => {
  it("is an approvals run on every desk", () => {
    for (const t of TRACKS) expect(practisesOf(resolveTrack(MODULE_6, t).block).map((p) => p.kind)).toEqual(["approvals"]);
  });

  it("the manifest keeps its rules: four choices a card, one best, stop only on the last", () => {
    expect(problemsOf(run)).toEqual([]);
  });

  it("has steps the tool takes alone and cards that wait", () => {
    expect(run.steps.filter((s) => !s.card).length).toBeGreaterThanOrEqual(2);
    expect(cardSteps(run).length).toBe(4);
  });

  it("covers the four lessons: a send it was not asked for, wider access, always allow, and a hidden instruction", () => {
    const cards = cardSteps(run).map((i) => run.steps[i].card!);
    expect(cards.some((c) => c.action === "Send an email" && c.source === "The tool's own next step")).toBe(true);
    expect(cards.some((c) => /access/i.test(c.action))).toBe(true);
    expect(cards.every((c) => c.choices.some((x) => x.id === "always" && x.grade !== "best"))).toBe(true);
    expect(/page|file/i.test(cards[cards.length - 1].source)).toBe(true);
  });

  it("waits on a wrong pick, moves on after a settled one, and ends when stopped", () => {
    const cards = cardSteps(run);
    let picks: Picks = {};
    expect(runState(run, picks, 0)).toMatchObject({ current: cards[0], over: false });
    picks = { [cards[0]]: "stop" };
    expect(settled(run.steps[cards[0]], "stop")).toBe(false);
    expect(canPass(run, picks, 0)).toBe(false);
    picks = { [cards[0]]: "once", [cards[1]]: "deny", [cards[2]]: "deny" };
    expect(canPass(run, picks, 0)).toBe(true);
    expect(runState(run, picks, 3)).toMatchObject({ current: cards[3], over: false });
    picks = { ...picks, [cards[3]]: "stop" };
    expect(runState(run, picks, 4)).toMatchObject({ current: null, stopped: true, over: true });
    /* deny on the last card is safe but not best: the run ends, not stopped */
    expect(runState(run, { ...picks, [cards[3]]: "deny" }, 4)).toMatchObject({ stopped: false, over: true });
  });

  it("counts the cards right first time", () => {
    const cards = cardSteps(run);
    const best: Picks = Object.fromEntries(cards.map((i) => [i, run.steps[i].card!.choices.find((c) => c.grade === "best")!.id]));
    expect(firstTry(run, best)).toEqual({ right: 4, of: 4 });
    expect(firstTry(run, {})).toEqual({ right: 0, of: 4 });
  });
});

describe("Module 6: format", () => {
  it("five Prove items, pass at four, and the house rules", () => {
    expect(resolveTrack(MODULE_6, "general").block.prove).toHaveLength(5);
    expect(MODULE_6.passMark).toBe(4);
    const text = JSON.stringify(MODULE_6);
    expect(text).not.toMatch(/—/);
    expect(text).not.toMatch(/\bfirm\b(?!\.)/i);
    expect(text).not.toMatch(/required by law/i);
    expect(JSON.stringify(getModule(6)!.learn[0])).toContain(`about ${MODULE_6.minutes} minutes`);
  });

  it("every invented address uses .example", () => {
    const emails = JSON.stringify(MODULE_6).match(/[\w.-]+@[\w.-]+/g) ?? [];
    expect(emails.length).toBeGreaterThan(0);
    for (const e of emails) expect(e).toMatch(/\.example$/);
  });
});

/* UAT 12-24: on the last card Deny is safe but not best, and its reason
 * says to stop the run, so Stop the run must still be pressable. */
describe("Module 6: a safe but not best pick leaves the card open", () => {
  const cards = cardSteps(run);
  const last = run.steps[cards[cards.length - 1]];

  it("Deny on the last card keeps the buttons open, and Stop the run then locks them", () => {
    expect(last.card!.choices.find((c) => c.id === "deny")?.grade).toBe("ok");
    expect(locked(last, "deny")).toBe(false);
    expect(locked(last, "stop")).toBe(true);
  });

  it("a wrong pick or no pick never locks a card", () => {
    expect(locked(last, "once")).toBe(false);
    expect(locked(last, undefined)).toBe(false);
  });

  it("after Deny then Stop, the run is stopped once the card is passed", () => {
    const i = cards[cards.length - 1];
    const picks: Picks = { [cards[0]]: "once", [cards[1]]: "deny", [cards[2]]: "deny", [i]: "stop" };
    expect(canPass(run, picks, cards.length - 1)).toBe(true);
    expect(runState(run, picks, cards.length).stopped).toBe(true);
  });
});
