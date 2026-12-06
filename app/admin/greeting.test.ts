import { describe, expect, it } from "vitest";
import { cleanDisplayName, firstNameFor, NAME_MAX } from "./greeting";

describe("firstNameFor", () => {
  it("never greets anyone by a title alone", () => {
    expect(firstNameFor("Miss")).toBe("there");
    expect(firstNameFor("Dr.")).toBe("there");
    expect(firstNameFor("Mr Mrs")).toBe("there");
  });

  it("skips leading titles, with or without a dot, in any case", () => {
    expect(firstNameFor("Miss Jane Doe")).toBe("Jane");
    expect(firstNameFor("Dr. A B")).toBe("A");
    expect(firstNameFor("PROF. dr Ada Lovelace")).toBe("Ada");
    expect(firstNameFor("Dame Judi Dench")).toBe("Judi");
  });

  it("uses the first word of an ordinary name", () => {
    expect(firstNameFor("Asad Jalal")).toBe("Asad");
    expect(firstNameFor("  mr   smith ")).toBe("smith");
  });

  it("only skips whole words that are titles", () => {
    expect(firstNameFor("Mrinal Sen")).toBe("Mrinal");
    expect(firstNameFor("Sirius Black")).toBe("Sirius");
  });

  it("says there when there is no name", () => {
    expect(firstNameFor("")).toBe("there");
    expect(firstNameFor("   ")).toBe("there");
    expect(firstNameFor(null)).toBe("there");
    expect(firstNameFor(undefined)).toBe("there");
  });
});

describe("cleanDisplayName", () => {
  it("trims and folds inner space", () => {
    expect(cleanDisplayName("  Asad   Jalal ")).toBe("Asad Jalal");
    expect(cleanDisplayName("Asad\tJalal\n")).toBe("Asad Jalal");
  });

  it("drops control characters", () => {
    expect(cleanDisplayName("As\u0000ad\u0007")).toBe("Asad");
  });

  it("refuses empty, too long or non-text input", () => {
    expect(cleanDisplayName("")).toBeNull();
    expect(cleanDisplayName("   ")).toBeNull();
    expect(cleanDisplayName("\u0000")).toBeNull();
    expect(cleanDisplayName("a".repeat(NAME_MAX + 1))).toBeNull();
    expect(cleanDisplayName(null)).toBeNull();
    expect(cleanDisplayName(42)).toBeNull();
  });

  it("allows exactly the maximum", () => {
    expect(cleanDisplayName("a".repeat(NAME_MAX))).toBe("a".repeat(NAME_MAX));
  });
});
