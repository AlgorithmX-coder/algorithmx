import { describe, expect, it } from "vitest";
import { DECOR_SELECTOR, isCurrent, noteFor } from "./simNotes";

describe("inbox drawn controls answer", () => {
  it("never matches the controls the lesson relies on", () => {
    expect(DECOR_SELECTOR).toContain(":not([data-k='report'])");
    expect(DECOR_SELECTOR).not.toMatch(/ibp-reportlink|ibo-item|ibp-sheet/);
    /* Teams' "Report this message" is a button.ibt-mi: only span menu items match */
    expect(DECOR_SELECTOR.split(", ").filter((x) => x.includes("ibt-mi"))).toEqual(["span.ibt-mi"]);
  });

  it("explains that moving or deleting is not reporting", () => {
    expect(noteFor("Delete")).toMatch(/not reporting/);
    expect(noteFor("Archive")).toMatch(/Report phishing/);
    expect(noteFor("Forward")).toMatch(/report it/);
    expect(noteFor("Block Caller")).toMatch(/Report Spam/);
  });

  it("names the control in a plain note otherwise, with no em dashes", () => {
    expect(noteFor("  My   Day ")).toBe("My Day works in the real app. Here, check each message and sort it.");
    for (const l of ["", "Reply", "Delete", "Sweep", "Copy link", "Close", "Search", "Like"]) {
      expect(noteFor(l)).not.toMatch(/—/);
      expect(noteFor(l)).not.toMatch(/\b(free|trial|pilot)\b/i);
    }
  });

  it("leaves the current tab alone", () => {
    expect(isCurrent({ active: "true" })).toBe(true);
    expect(isCurrent({ selected: "true" })).toBe(true);
    expect(isCurrent({ active: "false", selected: null })).toBe(false);
  });
});
