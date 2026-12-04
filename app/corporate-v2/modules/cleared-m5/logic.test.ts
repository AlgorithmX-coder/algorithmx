import { describe, expect, it } from "vitest";
import { MODULE_5 } from "@/app/ai-cleared/manifests/module5";
import { practisesOf, type TriagePractise } from "@/app/ai-cleared/engine/types";
import { allPicked, deskContent, isRight, rightCount, sceneOf, verdictTitle } from "./logic";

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
  it("the draft keeps placeholders and no restricted data", () => {
    for (const d of DESKS) {
      const c = deskContent(d);
      expect(c.clearPrompt, d).toMatch(/placeholder/);
      expect(c.clearPrompt, d).not.toMatch(/\{[A-Z]\}/);
      expect(c.clearPrompt, d).not.toMatch(/20-45-77|sickness|£85,000|heart surgery/);
    }
  });
  it("finance: the draft has Module 2's scripted reply; the bank line carries the bank details", () => {
    const c = deskContent("finance");
    expect(c.clearReply).toMatch(/\[contact name\]/);
    expect(c.bankPrompt).toMatch(/sort code 20-45-77, account 31190046/);
    expect(c.bankReply).toMatch(/20-45-77/);
    expect(deskContent("legal").clearReply).toBeNull();
  });
  it("HR: the reference names the people and the sickness absence", () => {
    const c = deskContent("hr");
    expect(c.referencePrompt).toMatch(/Daniel Achebe/);
    expect(c.referencePrompt).toMatch(/sickness absence/);
  });
  it("the quarter figure is Module 2's INTERNAL quarter item, finance's for legal", () => {
    expect(deskContent("finance").quarterFigure).toMatch(/Q3 aged debtors/);
    expect(deskContent("hr").quarterFigure).toMatch(/vacancies this quarter/);
    expect(deskContent("general").quarterFigure).toMatch(/complaints this quarter/);
    expect(deskContent("legal").quarterFigure).toMatch(/Q3 aged debtors/);
  });
  it("the client on the call is the desk's contact", () => {
    expect(deskContent("finance").client).toEqual({ name: "Daniel Okafor", company: "Ashcombe Building Supplies Ltd" });
    expect(deskContent("legal").client).toEqual({ name: "Sophie Lindqvist", company: "Redgrave Marine Ltd" });
    expect(deskContent("hr").client).toEqual({ name: "Priya Raman", company: "Northway Logistics" });
    expect(deskContent("general").client.name).toBe("Eleanor Vance");
    expect(deskContent("legal").matter).toBe("RM/0417");
  });
});
