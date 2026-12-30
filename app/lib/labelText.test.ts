import { describe, expect, it } from "vitest";
import { headlineText, plainLabel } from "./labelText";

describe("plainLabel", () => {
  it("joins plain parts with commas", () => {
    expect(plainLabel("VAULT \u00b7 GENERATE")).toBe("VAULT, GENERATE");
    expect(plainLabel("LONDON \u00b7 2005 \u00b7 COURT RECORD")).toBe("LONDON, 2005, COURT RECORD");
  });
  it("puts a colon after a leading label", () => {
    expect(plainLabel("NEXT MODULE \u00b7 Injection \u2192")).toBe("NEXT MODULE: Injection \u2192");
    expect(plainLabel("SEASON COMPLETE \u00b7 View your portfolio \u2192")).toBe("SEASON COMPLETE: View your portfolio \u2192");
    expect(plainLabel("AI FRONTIER COMPLETE \u00b7 Back to the posting \u2192")).toBe("AI FRONTIER COMPLETE: Back to the posting \u2192");
    expect(plainLabel("CASE \u00b7 RECON")).toBe("CASE: RECON");
  });
  it("leaves text with no dot alone", () => {
    expect(plainLabel("ARC SYSTEMS")).toBe("ARC SYSTEMS");
    expect(plainLabel("")).toBe("");
  });
});

describe("headlineText", () => {
  it("drops one final full stop only", () => {
    expect(headlineText("You can now read a web conversation.")).toBe("You can now read a web conversation");
    expect(headlineText("One idea. Two uses.")).toBe("One idea. Two uses");
  });
  it("keeps an ellipsis, a question mark and an exclamation mark", () => {
    for (const s of ["And then...", "And then\u2026", "Ready?", "Well done!", "No stop", ""]) expect(headlineText(s)).toBe(s);
  });
});
