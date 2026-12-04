import { describe, expect, it } from "vitest";
import {
  DATE,
  GBP,
  GBP0,
  PCT1,
  cellNumber,
  cellText,
  colName,
  formulaBarText,
  parseRange,
  rangeAddress,
  rangeOf,
  splitSentences,
  statusStats,
  suggestionParts,
  suggestionText,
  xlDate,
  type XlSheet,
} from "./sheet";

describe("cells", () => {
  it("names columns as Excel does", () => {
    expect([0, 25, 26, 27, 51, 52, 701, 702].map(colName)).toEqual(["A", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA"]);
  });

  it("shows pounds, percentages and UK dates", () => {
    expect(cellText({ n: 42300, fmt: GBP })).toBe("£42,300.00");
    expect(cellText({ n: 42300, fmt: GBP0 })).toBe("£42,300");
    expect(cellText({ n: 0.5104, fmt: PCT1 })).toBe("51.0%");
    expect(cellText({ n: xlDate(2026, 11, 30), fmt: DATE })).toBe("30/11/2026");
    expect(cellText({ n: xlDate(2026, 12, 4), fmt: DATE })).toBe("04/12/2026");
  });

  it("keeps plain strings and v exactly as given", () => {
    expect(cellText("£40,000")).toBe("£40,000");
    expect(cellText({ v: "Total", b: true })).toBe("Total");
    expect(cellText({ v: "shown", n: 1 })).toBe("shown");
    expect(cellText(undefined)).toBe("");
  });

  it("puts the formula, or the kept value, in the formula bar", () => {
    expect(formulaBarText({ n: 82870, fmt: GBP, f: "=SUM(C5:C8)" })).toBe("=SUM(C5:C8)");
    expect(formulaBarText({ n: 42300, fmt: GBP })).toBe("42300");
    expect(formulaBarText({ n: 0.5104, fmt: PCT1 })).toBe("51.04%");
    expect(formulaBarText({ n: xlDate(2026, 11, 30), fmt: DATE })).toBe("30/11/2026");
    expect(formulaBarText("Brightwater Logistics Ltd")).toBe("Brightwater Logistics Ltd");
    expect(formulaBarText({ v: "Total" })).toBe("Total");
  });

  it("reads numbers from n or from typed figures", () => {
    expect(cellNumber({ n: 12 })).toBe(12);
    expect(cellNumber("£40,000")).toBe(40000);
    expect(cellNumber("12%")).toBeCloseTo(0.12);
    expect(cellNumber("(1,200)")).toBe(-1200);
    expect(cellNumber("61 days")).toBeNull();
    expect(cellNumber("")).toBeNull();
  });
});

describe("ranges", () => {
  it("orders corners whichever way they were dragged", () => {
    expect(rangeOf({ r: 7, c: 3 }, { r: 4, c: 2 })).toEqual({ r1: 4, c1: 2, r2: 7, c2: 3 });
  });

  it("writes and reads addresses", () => {
    expect(rangeAddress({ r1: 4, c1: 2, r2: 7, c2: 2 })).toBe("C5:C8");
    expect(rangeAddress({ r1: 8, c1: 2, r2: 8, c2: 2 })).toBe("C9");
    expect(parseRange("C5:C8")).toEqual({ r1: 4, c1: 2, r2: 7, c2: 2 });
    expect(parseRange("c9")).toEqual({ r1: 8, c1: 2, r2: 8, c2: 2 });
    expect(parseRange("D8:B2")).toEqual({ r1: 1, c1: 1, r2: 7, c2: 3 });
    expect(parseRange("nonsense")).toBeUndefined();
  });
});

describe("status bar totals", () => {
  const sheet: XlSheet = {
    name: "Debtors",
    rows: [
      ["Client", "Amount", "Days"],
      ["A", { n: 42300, fmt: GBP }, { n: 61 }],
      ["B", { n: 9850, fmt: GBP }, { n: 34 }],
      ["C", { n: 3120, fmt: GBP }, { n: 12 }],
      ["D", { n: 27600, fmt: GBP }, { n: 92 }],
    ],
  };

  it("shows nothing for one cell", () => {
    expect(statusStats(sheet, { r1: 1, c1: 1, r2: 1, c2: 1 })).toBeNull();
  });

  it("gives Average, Count and Sum in the cells' own format", () => {
    expect(statusStats(sheet, { r1: 1, c1: 1, r2: 4, c2: 1 })).toEqual({ average: "£20,717.50", count: 4, sum: "£82,870.00" });
  });

  it("counts text but adds only numbers", () => {
    expect(statusStats(sheet, { r1: 0, c1: 1, r2: 4, c2: 1 })).toEqual({ average: "£20,717.50", count: 5, sum: "£82,870.00" });
  });

  it("gives Count alone for text", () => {
    expect(statusStats(sheet, { r1: 0, c1: 0, r2: 4, c2: 0 })).toEqual({ count: 5 });
  });

  it("ignores empty cells and needs two filled", () => {
    expect(statusStats(sheet, { r1: 1, c1: 2, r2: 9, c2: 2 })).toEqual({ average: "49.75", count: 4, sum: "199" });
    expect(statusStats(sheet, { r1: 4, c1: 2, r2: 9, c2: 3 })).toBeNull();
  });

  it("reads typed figures as Excel would", () => {
    const typed: XlSheet = { name: "S", rows: [["£40,000"], ["£30,000"]] };
    expect(statusStats(typed, { r1: 0, c1: 0, r2: 1, c2: 0 })).toEqual({ average: "£35,000", count: 2, sum: "£70,000" });
  });
});

describe("Copilot reply text", () => {
  it("splits prose into sentences", () => {
    expect(splitSentences("Total outstanding is £82,870 across four clients. Two clients are over 60 days. Halcyon Dental Group's £3,120 is within terms.")).toEqual([
      "Total outstanding is £82,870 across four clients.",
      "Two clients are over 60 days.",
      "Halcyon Dental Group's £3,120 is within terms.",
    ]);
  });

  it("does not split inside figures or after e.g.", () => {
    expect(splitSentences("The rate is 4.2% this month. See e.g. Brightwater for the oldest. £27,600 is on a plan.")).toEqual([
      "The rate is 4.2% this month.",
      "See e.g. Brightwater for the oldest.",
      "£27,600 is on a plan.",
    ]);
  });

  it("keeps a single sentence whole", () => {
    expect(splitSentences("Brightwater.")).toEqual(["Brightwater."]);
    expect(splitSentences("")).toEqual([]);
  });

  it("marks a suggestion's fill-ins", () => {
    expect(suggestionParts("Add a column for {description}")).toEqual([{ t: "Add a column for " }, { t: "description", slot: true }]);
    expect(suggestionText("Add a column for {description}")).toBe("Add a column for description");
    expect(suggestionParts("Create a table")).toEqual([{ t: "Create a table" }]);
  });
});
