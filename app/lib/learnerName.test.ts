import { describe, expect, it } from "vitest";
import { HONORIFICS, PREFERRED_NAME_MAX, cleanPreferredName, firstNameOf, preferredNameProblem } from "./learnerName";

describe("firstNameOf", () => {
  it("uses the preferred name when one is set", () => {
    expect(firstNameOf("Mrs Jane Smith", "jane@example.com", "Jane")).toBe("Jane");
    expect(firstNameOf("Robert Jones", null, "Bob")).toBe("Bob");
    expect(firstNameOf("Mary Ann Evans", null, "Mary Ann")).toBe("Mary Ann");
  });

  it("falls back to the full name when the preferred name is empty or only spaces", () => {
    expect(firstNameOf("Jane Smith", null, "")).toBe("Jane");
    expect(firstNameOf("Jane Smith", null, "   ")).toBe("Jane");
    expect(firstNameOf("Jane Smith", null, null)).toBe("Jane");
    expect(firstNameOf("Jane Smith", null, undefined)).toBe("Jane");
  });

  it("skips a title at the start of the full name", () => {
    expect(firstNameOf("Mrs Jane Smith", null)).toBe("Jane");
    expect(firstNameOf("Mr John Smith", null)).toBe("John");
    expect(firstNameOf("Ms Priya Nair", null)).toBe("Priya");
    expect(firstNameOf("Miss Lee Danvers", null)).toBe("Lee");
    expect(firstNameOf("Mx Sam Rivera", null)).toBe("Sam");
    expect(firstNameOf("Dr Helen Okonkwo", null)).toBe("Helen");
    expect(firstNameOf("Prof Ada Lovelace", null)).toBe("Ada");
    expect(firstNameOf("Professor Ada Lovelace", null)).toBe("Ada");
    expect(firstNameOf("Sir Tim Berners-Lee", null)).toBe("Tim");
    expect(firstNameOf("Dame Judi Dench", null)).toBe("Judi");
    expect(firstNameOf("Rev Richard Coles", null)).toBe("Richard");
  });

  it("skips a title with a full stop, in any case, and more than one title", () => {
    expect(firstNameOf("Mrs. Jane Smith", null)).toBe("Jane");
    expect(firstNameOf("DR. helen okonkwo", null)).toBe("helen");
    expect(firstNameOf("mrs jane smith", null)).toBe("jane");
    expect(firstNameOf("Prof. Dr. Ada Lovelace", null)).toBe("Ada");
    expect(firstNameOf("  Mrs   Jane  Smith ", null)).toBe("Jane");
  });

  it("does not mistake a name that starts like a title for one", () => {
    expect(firstNameOf("Missy Elliott", null)).toBe("Missy");
    expect(firstNameOf("Drew Barrymore", null)).toBe("Drew");
    expect(firstNameOf("Sirius Black", null)).toBe("Sirius");
    expect(firstNameOf("Damien Hirst", null)).toBe("Damien");
    expect(firstNameOf("Jane Smith", null)).toBe("Jane");
    expect(firstNameOf("Cher", null)).toBe("Cher");
  });

  it("keeps a name that is only a title, and falls back to the email, then to 'there'", () => {
    expect(firstNameOf("Dr", null)).toBe("Dr");
    expect(firstNameOf("", "jane.smith@example.com")).toBe("Jane.smith");
    expect(firstNameOf(null, "sam@example.com")).toBe("Sam");
    expect(firstNameOf(null, null)).toBe("there");
  });

  it("covers every title the brief lists", () => {
    expect([...HONORIFICS].sort()).toEqual(["dame", "dr", "miss", "mr", "mrs", "ms", "mx", "prof", "professor", "rev", "sir"]);
  });
});

describe("cleanPreferredName", () => {
  it("strips markup and control characters and collapses white space", () => {
    expect(cleanPreferredName("<b>Jane</b>")).toBe("Jane");
    expect(cleanPreferredName("<script>alert(1)</script>Jo")).toBe("alert(1) Jo");
    expect(cleanPreferredName("Ja<ne")).toBe("Ja ne");
    expect(cleanPreferredName("  Mary \n\t Ann  ")).toBe("Mary Ann");
  });
  it("turns empty input into null, and anything not a string into null", () => {
    expect(cleanPreferredName("")).toBeNull();
    expect(cleanPreferredName("   ")).toBeNull();
    expect(cleanPreferredName("<i></i>")).toBeNull();
    expect(cleanPreferredName(42)).toBeNull();
    expect(cleanPreferredName(undefined)).toBeNull();
  });
  it("keeps at most the maximum length", () => {
    expect(cleanPreferredName("x".repeat(100))).toHaveLength(PREFERRED_NAME_MAX);
  });
});

describe("preferredNameProblem", () => {
  it("accepts empty (optional) and a normal name", () => {
    expect(preferredNameProblem(undefined)).toBeNull();
    expect(preferredNameProblem("")).toBeNull();
    expect(preferredNameProblem("Jane")).toBeNull();
  });
  it("refuses a name that is too long, or not text", () => {
    expect(preferredNameProblem("x".repeat(PREFERRED_NAME_MAX + 1))).toMatch(/40 characters/);
    expect(preferredNameProblem(7)).toMatch(/name/);
  });
});
