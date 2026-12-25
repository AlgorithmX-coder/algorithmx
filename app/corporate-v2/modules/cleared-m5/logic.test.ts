import { describe, expect, it } from "vitest";
import { MODULE_5 } from "@/app/ai-cleared/manifests/module5";
import { practisesOf, type TriagePractise } from "@/app/ai-cleared/engine/types";
import { allPicked, deskContent, GUESS, isRight, rightCount, sceneOf, verdictTitle } from "./logic";

const DESKS = ["finance", "legal", "hr", "general"] as const;
const triageOf = (d: (typeof DESKS)[number]) => practisesOf(MODULE_5.tracks[d]!).find((p) => p.kind === "triage") as TriagePractise;
const id = (s: string) => s;

describe("cleared M5 triage: scenes", () => {
  it("every incident on every desk has a scene", () => {
    for (const d of DESKS) for (const inc of triageOf(d).incidents) expect(sceneOf(inc), `${d}: ${inc.title}`).not.toBeNull();
  });
  it("each desk's fifth incident is its own", () => {
    expect(triageOf("finance").incidents.map(sceneOf)).toEqual(["extension", "draft", "notetaker", "total", "bank", "faq"]);
    expect(triageOf("legal").incidents.map(sceneOf)[4]).toBe("bundle");
    expect(triageOf("hr").incidents.map(sceneOf)[4]).toBe("reference");
    expect(triageOf("general").incidents.map(sceneOf)[4]).toBe("phone");
  });
});

describe("cleared M5 triage: marking as the live player", () => {
  const pr = triageOf("general");
  it("says Correct. on the right column", () => {
    expect(verdictTitle(pr, pr.incidents[0], "today", id)).toBe("Correct.");
  });
  it("names the right column on a wrong pick", () => {
    expect(verdictTitle(pr, pr.incidents[1], "today", id)).toBe("No harm done.");
    expect(verdictTitle(pr, pr.incidents[3], "none", (s) => s.replace("{{firm.contact}}", "Priya"))).toBe("Tell your manager this week.");
    expect(verdictTitle(pr, pr.incidents[0], "none", (s) => s.replace("{{firm.contact}}", "Priya"))).toBe("Tell Priya today.");
  });
  it("counts and gates", () => {
    const picks = { 0: "today", 1: "none", 2: "manager" } as const;
    expect(isRight(pr.incidents[2], picks[2])).toBe(false);
    expect(rightCount(pr, picks)).toBe(2);
    expect(allPicked(pr, picks)).toBe(false);
    expect(allPicked(pr, { 0: "none", 1: "none", 2: "none", 3: "none", 4: "none", 5: "none" })).toBe(true);
  });
});

describe("cleared M5 triage: the screens read Module 2's desks", () => {
  it("finance: the bank line carries the bank details", () => {
    const c = deskContent("finance");
    expect(c.bankPrompt).toMatch(/sort code 00-45-77, account 31190046/);
    expect(c.bankReply).toMatch(/00-45-77/);
  });
  it("HR: the reference names the people and the sickness absence", () => {
    const c = deskContent("hr");
    expect(c.referencePrompt).toMatch(/Daniel Achebe/);
    expect(c.referencePrompt).toMatch(/sickness absence/);
  });
  it("the client on the call is the desk's contact", () => {
    expect(deskContent("finance").client).toEqual({ name: "Daniel Okafor", company: "Ashcombe Building Supplies Ltd" });
    expect(deskContent("legal").client).toEqual({ name: "Sophie Lindqvist", company: "Redgrave Marine Ltd" });
    expect(deskContent("hr").client).toEqual({ name: "Priya Raman", company: "Northway Logistics" });
    expect(deskContent("general").client.name).toBe("Eleanor Vance");
    expect(deskContent("legal").matter).toBe("RM/0417");
  });
});

describe("cleared M5 triage: the screens match the incidents (UAT 24 Dec, rows 34 to 36)", () => {
  it("the draft has gaps for the client's name and the amount, and nothing from work", () => {
    const body = triageOf("general").incidents[1].body;
    expect(body).toMatch(/gaps for the client's name and the amount/);
    expect(GUESS.draftAsk).toMatch(/placeholder for their name/);
    expect(GUESS.draftAsk).toMatch(/placeholder for the amount/);
    expect(GUESS.draftAsk).not.toMatch(/garden office|her family|refund|order number|ORD-|invoice/i);
    expect(GUESS.draftReply).toMatch(/\[client name\]/);
    expect(GUESS.draftReply).toMatch(/\[amount\]/);
  });
  it("the quarter total is the department's quarter figures, pasted", () => {
    expect(triageOf("general").incidents[3].body).toMatch(/pasted the department's real quarter figures/);
    expect(GUESS.chartAsk).toMatch(/quarter figures/);
    expect(GUESS.chartAsk).not.toMatch(/photo|screenshot|complaints/i);
  });
  it("every reply on a sent message is finished", () => {
    for (const r of [GUESS.draftReply, GUESS.chartReply, GUESS.faqReply, GUESS.referenceReply, GUESS.readOutReply("Hannah", "Eleanor Vance")]) expect(r.length).toBeGreaterThan(40);
    expect(deskContent("hr").referencePrompt).toMatch(/Daniel Achebe/);
    expect(GUESS.referenceReply).toMatch(/Daniel Achebe/);
  });
  it("incident 1 names the system the screen shows", () => {
    for (const d of DESKS) expect(triageOf(d).incidents[0].body).toMatch(/invoice system/);
  });
  it("incident 1's reason names the same system, not client pages", () => {
    for (const d of DESKS) {
      const inc = triageOf(d).incidents[0];
      expect(inc.why).toMatch(/invoice system/);
      expect(`${inc.body} ${inc.why}`).not.toMatch(/client/i);
    }
  });
});
