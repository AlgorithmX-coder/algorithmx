import { describe, expect, it } from "vitest";
import { caseWords } from "./place";

describe("caseWords", () => {
  it("reads an Explorers case number once, in plain case", () => {
    expect(caseWords("CASE 011")).toBe("Case 011");
    expect(caseWords("case 2")).toBe("Case 2");
    expect(caseWords("012")).toBe("Case 012");
    expect(caseWords("")).toBe("Case");
  });
});
