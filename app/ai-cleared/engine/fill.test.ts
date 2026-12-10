import { describe, expect, it } from "vitest";
import { GENERIC_FIRM, DEFAULT_FIRM, PRACTICE_FIRM_NAME, GENERIC_CONTACT, fill, startsSentence } from "./types";

const ctx = { firm: GENERIC_FIRM, tool: "copilot" as const };

describe("the generic firm view (owner ruling 2026-12-09)", () => {
  it("names the practice company and a generic contact, and holds no company information", () => {
    expect(GENERIC_FIRM.name).toBe("Marlow Fenwick LLP");
    expect(PRACTICE_FIRM_NAME).toBe("Marlow Fenwick LLP");
    expect(GENERIC_FIRM.contactName).toBe("your manager or IT team");
    expect(GENERIC_CONTACT).toBe("your manager or IT team");
    expect(GENERIC_FIRM.contactRole).toBe("");
    expect(GENERIC_FIRM.approvedTools).toEqual([]);
    expect(GENERIC_FIRM.askFirstTools).toEqual([]);
    expect(GENERIC_FIRM.bannedTools).toEqual([]);
    expect(GENERIC_FIRM.classNames).toEqual({ P: "PUBLIC", I: "INTERNAL", C: "CONFIDENTIAL", R: "RESTRICTED" });
  });

  it("is what DEFAULT_FIRM points at", () => {
    expect(DEFAULT_FIRM).toBe(GENERIC_FIRM);
  });
});

describe("fill", () => {
  it("leaves a slot in mid-sentence as it is", () => {
    expect(fill("Tell {{firm.contact}} straight away.", ctx)).toBe("Tell your manager or IT team straight away.");
    expect(fill("You work at {{firm.name}}.", ctx)).toBe("You work at Marlow Fenwick LLP.");
  });

  it("capitalises a slot at the start of the text", () => {
    expect(fill("{{firm.contact}} will want to know.", ctx)).toBe("Your manager or IT team will want to know.");
  });

  it("capitalises a slot after a full stop, a question mark or an exclamation mark", () => {
    expect(fill("Stop. {{firm.contact}} decides.", ctx)).toBe("Stop. Your manager or IT team decides.");
    expect(fill("Unsure? {{firm.contact}} can help.", ctx)).toBe("Unsure? Your manager or IT team can help.");
    expect(fill("Wait! {{firm.contact}} first.", ctx)).toBe("Wait! Your manager or IT team first.");
    expect(fill("He said \"stop.\" {{firm.contact}} agreed.", ctx)).toBe("He said \"stop.\" Your manager or IT team agreed.");
  });

  it("capitalises a slot after a line break", () => {
    expect(fill("First line\n{{firm.contact}} next.", ctx)).toBe("First line\nYour manager or IT team next.");
  });

  it("capitalises a slot just inside an opening quote", () => {
    expect(fill("\"{{firm.contact}} said no.\"", ctx)).toBe("\"Your manager or IT team said no.\"");
    expect(fill("She wrote: “{{firm.contact}} is copied in.”", ctx)).toBe("She wrote: “Your manager or IT team is copied in.”");
  });

  it("does not capitalise after a comma, a colon or inside a word", () => {
    expect(fill("If in doubt, {{firm.contact}} decides.", ctx)).toBe("If in doubt, your manager or IT team decides.");
    expect(fill("Who to tell: {{firm.contact}}.", ctx)).toBe("Who to tell: your manager or IT team.");
    expect(fill("e.g.{{firm.contact}}", ctx)).toBe("e.g.your manager or IT team");
  });

  it("fills the other slots, with the learner's tool when no tool is listed", () => {
    expect(fill("Open {{tool}} and {{firm.approved}}.", { ...ctx, tool: "chatgpt" })).toBe("Open ChatGPT and ChatGPT.");
    expect(fill("{{class.P}}, {{class.I}}, {{class.C}}, {{class.R}}", ctx)).toBe("PUBLIC, INTERNAL, CONFIDENTIAL, RESTRICTED");
    expect(fill("Ask {{firm.contact}}{{firm.contactRole}}.", ctx)).toBe("Ask your manager or IT team.");
  });

  it("leaves a text that is the slot alone as it is: a field value, not a sentence", () => {
    expect(fill("{{firm.contact}}", ctx)).toBe("your manager or IT team");
    expect(fill("{{firm.name}}", ctx)).toBe("Marlow Fenwick LLP");
  });

  it("leaves an unknown slot untouched", () => {
    expect(fill("Hello {{learner.name}}.", ctx)).toBe("Hello {{learner.name}}.");
  });

  it("never leaves a known slot behind", () => {
    const all = "{{firm.name}} {{firm.contact}} {{firm.contactRole}} {{firm.approved}} {{tool}} {{class.P}} {{class.I}} {{class.C}} {{class.R}}";
    expect(fill(all, ctx)).not.toMatch(/\{\{/);
  });
});

describe("startsSentence", () => {
  it("reads the text before the slot", () => {
    expect(startsSentence("x", 0)).toBe(true);
    expect(startsSentence("Done. x", 6)).toBe(true);
    expect(startsSentence("Done.) x", 7)).toBe(true);
    expect(startsSentence("Ask x", 4)).toBe(false);
    expect(startsSentence("don't x", 6)).toBe(false);
  });
});
