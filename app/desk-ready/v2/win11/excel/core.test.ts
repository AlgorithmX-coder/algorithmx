import { describe, expect, it } from "vitest";
import { colIndex, colName, parseRange, rangeText } from "./addr";
import { adjustFormula, criterion, formulaProblem, normalizeFormula, renameSheetRefs, shiftFormula, tokenize, argumentAt } from "./formula";
import { editText, formatValue, generalNumber, parseInput, serialFromYmd } from "./values";
import { compute, copyRange, displayText, effectiveFmt, formulaBarText, newWorkbook, valueOf, wbReducer, workbookOut, type WbAction, type Workbook } from "./workbook";

const TODAY = serialFromYmd(2026, 11, 30);
const run = (wb: Workbook, ...actions: WbAction[]) => actions.reduce(wbReducer, wb);
const typed = (cells: Record<string, string>, sheet = 0) => (wb: Workbook) =>
  Object.entries(cells).reduce((w, [k, t]) => {
    const r = parseRange(k)!;
    return wbReducer(w, { type: "input", sheet, at: { r: r.r0, c: r.c0 }, text: t, today: TODAY });
  }, wb);
const book = (cells: Record<string, string>, names?: string[]) => typed(cells)(newWorkbook(names));
const val = (wb: Workbook, a: string, si = 0) => {
  const r = parseRange(a)!;
  return valueOf(wb, compute(wb, TODAY), si, r.r0, r.c0);
};
const shown = (wb: Workbook, a: string, si = 0) => {
  const r = parseRange(a)!;
  return displayText(wb, compute(wb, TODAY), si, r.r0, r.c0);
};

describe("addresses", () => {
  it("names columns past Z", () => {
    expect(colName(0)).toBe("A");
    expect(colName(25)).toBe("Z");
    expect(colName(26)).toBe("AA");
    expect(colName(16383)).toBe("XFD");
    expect(colIndex("AB")).toBe(27);
  });
  it("reads the Name Box", () => {
    expect(rangeText(parseRange("b5")!)).toBe("B5");
    expect(rangeText(parseRange("c9:a1")!)).toBe("A1:C9");
    expect(rangeText(parseRange("C:C")!)).toBe("C:C");
    expect(rangeText(parseRange("3:4")!)).toBe("3:4");
    expect(parseRange("hello")).toBeUndefined();
  });
});

describe("typing values (UK settings)", () => {
  it("recognises numbers, money, percentages and dates", () => {
    expect(parseInput("42", undefined, 2026)).toEqual({ kind: "value", v: 42 });
    expect(parseInput("£4.50", undefined, 2026)).toEqual({ kind: "value", v: 4.5, fmt: { type: "currency", dp: 2 } });
    expect(parseInput("25%", undefined, 2026)).toEqual({ kind: "value", v: 0.25, fmt: { type: "percent", dp: 0 } });
    expect(parseInput("14/11/2026", undefined, 2026)).toEqual({ kind: "value", v: serialFromYmd(2026, 11, 14), fmt: { type: "shortDate" } });
    expect(parseInput("1,250", undefined, 2026)).toMatchObject({ v: 1250 });
  });
  it("keeps impossible dates and apostrophe text as text", () => {
    expect(parseInput("31/09/2026", undefined, 2026)).toEqual({ kind: "value", v: "31/09/2026" });
    expect(parseInput("'01632 960 118", undefined, 2026)).toEqual({ kind: "value", v: "01632 960 118", quote: true });
    expect(parseInput("'0012", undefined, 2026)).toMatchObject({ v: "0012", quote: true });
  });
  it("a Percentage cell takes 20 as 20%", () => {
    expect(parseInput("20", { type: "percent" }, 2026)).toEqual({ kind: "value", v: 0.2 });
  });
  it("formats like Excel", () => {
    expect(formatValue(1234.5, { type: "currency", dp: 2 })).toBe("£1,234.50");
    expect(formatValue(-5, { type: "currency", dp: 2 })).toBe("-£5.00");
    expect(formatValue(0.165, { type: "percent", dp: 0 })).toBe("17%");
    expect(formatValue(serialFromYmd(2026, 11, 14), { type: "shortDate" })).toBe("14/11/2026");
    expect(formatValue(serialFromYmd(2026, 11, 14), { type: "longDate" })).toBe("14 November 2026");
    expect(formatValue(0, { type: "accounting", dp: 2 })).toBe("£ -");
    expect(generalNumber(1 / 3)).toBe("0.333333333");
    expect(generalNumber(93.432)).toBe("93.432");
    expect(editText(0.25, { type: "percent" })).toBe("25%");
    expect(editText(serialFromYmd(2026, 11, 14), { type: "shortDate" })).toBe("14/11/2026");
  });
});

describe("formulas", () => {
  it("does v1's sums: Orders and Sales this week", () => {
    const wb = book({ A1: "Qty", B1: "Price", C1: "Total", A2: "12", B2: "£4.50", C2: "=a2*b2", A3: "6", B3: "£18.00", C3: "=A3*B3", A4: "=SUM(A2:A3)", B4: "=average(B2:B3)" });
    expect(val(wb, "C2")).toBe(54);
    expect(shown(wb, "C2")).toBe("£54.00");
    expect(formulaBarText(wb, 0, 1, 2)).toBe("=A2*B2");
    expect(val(wb, "A4")).toBe(18);
    expect(val(wb, "B4")).toBe(11.25);
    expect(shown(wb, "B4")).toBe("£11.25");
  });
  it("COUNTIF and SUMIF with text, comparisons, cells and wildcards", () => {
    const wb = book({ A1: "Late", A2: "late", A3: "On time", A4: "Late", B1: "600", B2: "200", B3: "800", B4: "50", C1: "Late", D1: '=COUNTIF(A1:A4,"Late")', D2: '=COUNTIF(B1:B4,">500")', D3: "=SUMIF(A1:A4,C1,B1:B4)", D4: '=COUNTIF(A:A,"L*")', D5: '=COUNTIF(A1:A4,"<>Late")' });
    expect(val(wb, "D1")).toBe(3);
    expect(val(wb, "D2")).toBe(2);
    expect(val(wb, "D3")).toBe(850);
    expect(val(wb, "D4")).toBe(3);
    expect(val(wb, "D5")).toBe(1);
  });
  it("gives Excel's real errors", () => {
    const wb = book({ A1: "5", A2: "0", B1: "=A1/A2", B2: "=SUMM(A1)", B3: '=A1+"x"', B4: "=AVERAGE(C1:C3)", B5: "=Sheet9!A1" });
    expect(shown(wb, "B1")).toBe("#DIV/0!");
    expect(shown(wb, "B2")).toBe("#NAME?");
    expect(shown(wb, "B3")).toBe("#VALUE!");
    expect(shown(wb, "B4")).toBe("#DIV/0!");
    expect(shown(wb, "B5")).toBe("#REF!");
  });
  it("IF, ROUND, comparisons and joining text", () => {
    const wb = book({ A1: "12", A2: '=IF(A1>10,"Reorder","OK")', A3: "=ROUND(2.345,2)", A4: "=ROUND(-2.5,0)", A5: '="Total: "&A1', A6: "=-2^2", A7: "=10%*A1" });
    expect(val(wb, "A2")).toBe("Reorder");
    expect(val(wb, "A3")).toBe(2.35);
    expect(val(wb, "A4")).toBe(-3);
    expect(val(wb, "A5")).toBe("Total: 12");
    expect(val(wb, "A6")).toBe(4);
    expect(val(wb, "A7")).toBe(1.2);
  });
  it("lookups", () => {
    const wb = book({ A1: "Lids", B1: "11.4", A2: "Cups", B2: "18", D1: '=VLOOKUP("cups",A1:B2,2,FALSE)', D2: '=XLOOKUP("Lids",A1:A2,B1:B2)', D3: '=VLOOKUP("Spoons",A1:B2,2,FALSE)', D4: '=XLOOKUP("Spoons",A1:A2,B1:B2,"None")', D5: "=INDEX(B1:B2,MATCH(\"Cups\",A1:A2,0))" });
    expect(val(wb, "D1")).toBe(18);
    expect(val(wb, "D2")).toBe(11.4);
    expect(shown(wb, "D3")).toBe("#N/A");
    expect(val(wb, "D4")).toBe("None");
    expect(val(wb, "D5")).toBe(18);
  });
  it("TODAY comes from the simulator clock and shows as a date", () => {
    const wb = book({ A1: "=TODAY()", A2: "=A1+7" });
    expect(val(wb, "A1")).toBe(TODAY);
    expect(shown(wb, "A1")).toBe("30/11/2026");
    expect(shown(wb, "A2")).toBe("07/12/2026");
  });
  it("cross-sheet references, quoted names and renames", () => {
    let wb = book({ A1: "10" }, ["Sheet1", "Aisle C"]);
    wb = typed({ B1: "120" }, 1)(wb);
    wb = typed({ A2: "='Aisle C'!B1+A1", A3: "=SUM('Aisle C'!B1:B3)" })(wb);
    expect(val(wb, "A2")).toBe(130);
    wb = run(wb, { type: "renameSheet", sheet: 1, name: "December" });
    expect(formulaBarText(wb, 0, 1, 0)).toBe("=December!B1+A1");
    expect(val(wb, "A2")).toBe(130);
    wb = run(wb, { type: "deleteSheet", sheet: 1 });
    expect(formulaBarText(wb, 0, 1, 0)).toBe("=#REF!+A1");
    expect(shown(wb, "A2")).toBe("#REF!");
  });
  it("a loop shows 0 and is reported", () => {
    const wb = book({ A1: "=B1", B1: "=A1+1" });
    expect(val(wb, "A1")).toBeTypeOf("number");
    expect(compute(wb, TODAY).circular.length).toBeGreaterThan(0);
  });
  it("is tidied and checked on Enter", () => {
    expect(normalizeFormula("=sum(b2:b6")).toBe("=SUM(B2:B6)");
    expect(formulaProblem("=SUM(1,")).toMatch(/problem/);
    expect(formulaProblem("=ROUND(1)")).toMatch(/too few/);
    expect(formulaProblem("=IF(A1>1,2,3,4)")).toMatch(/too many/);
    expect(formulaProblem("=SUM(A1:A4)")).toBeNull();
  });
  it("tooltips know the argument under the caret", () => {
    expect(argumentAt("=SUMIF(C2:C11,I2,", 17)).toEqual({ name: "SUMIF", index: 2 });
    expect(argumentAt("=ROUND(SUM(A1:A3)", 17)).toEqual({ name: "ROUND", index: 0 });
    expect(argumentAt("=ROUND(SUM(A1:A3", 14)).toEqual({ name: "SUM", index: 0 });
  });
  it("criteria match COUNTIF's rules", () => {
    expect(criterion(">500")(600)).toBe(true);
    expect(criterion(">500")("600")).toBe(false);
    expect(criterion("Late")("LATE")).toBe(true);
    expect(criterion("")(null)).toBe(true);
    expect(criterion("B?ight*")("Brightline Supplies")).toBe(true);
  });
  it("tokenizes cross-sheet and absolute references", () => {
    const refs = tokenize("='Aisle C'!$B$9+Sheet2!A1:B3+C:C").filter((t) => t.k === "ref");
    expect(refs.map((t) => t.s)).toEqual(["'Aisle C'!$B$9", "Sheet2!A1:B3", "C:C"]);
  });
});

describe("reference rewriting", () => {
  it("copy and fill move relative references only (v1's shiftRefs cases)", () => {
    expect(shiftFormula("=E2-F2", 1, 0)).toBe("=E3-F3");
    expect(shiftFormula("=SUM(G2:G11)", 2, 0)).toBe("=SUM(G4:G13)");
    expect(shiftFormula("=A1/$A$3", 1, 0)).toBe("=A2/$A$3");
    expect(shiftFormula("=A1/A$3", 1, 0)).toBe("=A2/A$3");
    expect(shiftFormula("=$A1/A3", 1, 0)).toBe("=$A2/A4");
    expect(shiftFormula("=A1+B$1", 0, 2)).toBe("=C1+D$1");
    expect(shiftFormula("=A1", -1, 0)).toBe("=#REF!");
    expect(shiftFormula('=COUNTIF(C2:C8,"A1")', 1, 0)).toBe('=COUNTIF(C3:C9,"A1")');
  });
  it("inserting and deleting rows and columns", () => {
    const s = { axis: "row" as const, at: 4, count: 2 };
    expect(adjustFormula("=SUM(B2:B10)+B3+B6", "Sheet1", "Sheet1", s)).toBe("=SUM(B2:B12)+B3+B8");
    expect(adjustFormula("=Other!B6", "Sheet1", "Sheet1", s)).toBe("=Other!B6");
    const d = { axis: "row" as const, at: 4, count: -2 };
    expect(adjustFormula("=SUM(B2:B10)+B5+B8", "Sheet1", "Sheet1", d)).toBe("=SUM(B2:B8)+#REF!+B6");
    expect(adjustFormula("=SUM(B5:B6)", "Sheet1", "Sheet1", d)).toBe("=SUM(#REF!)");
    expect(adjustFormula("=C1*D1", "Sheet1", "Sheet1", { axis: "col", at: 2, count: 1 })).toBe("=D1*E1");
    expect(renameSheetRefs("='Sheet 1'!A1", "Sheet 1", "Stock")).toBe("=Stock!A1");
  });
});

describe("the workbook reducer", () => {
  const orders = () =>
    book({ A1: "Order no", B1: "Customer", C1: "Qty", D1: "Unit price", E1: "Total", A2: "4401", B2: "Harlow Foods", C2: "12", D2: "£4.50", E2: "=C2*D2", A3: "4402", B3: "Bright Cafe", C3: "6", D3: "£18.00", A4: "4403", B4: "Kent Bakery", C4: "20", D4: "£14.20" });

  it("fill down copies a formula with its references moving (v1 FillLab)", () => {
    const wb = run(orders(), { type: "fill", sheet: 0, src: parseRange("E2")!, to: parseRange("E2:E4")!, today: TODAY });
    expect(formulaBarText(wb, 0, 3, 4)).toBe("=C4*D4");
    expect([val(wb, "E2"), val(wb, "E3"), val(wb, "E4")]).toEqual([54, 108, 284]);
    expect(shown(wb, "E4")).toBe("£284.00");
  });
  it("fill series: numbers, dates, weekdays, months, Item 1", () => {
    let wb = book({ A1: "1", A2: "2", B1: "Monday", C1: "Jan", D1: "14/11/2026", E1: "Item 1", F1: "5" });
    wb = run(
      wb,
      { type: "fill", sheet: 0, src: parseRange("A1:A2")!, to: parseRange("A1:A5")!, today: TODAY },
      { type: "fill", sheet: 0, src: parseRange("B1")!, to: parseRange("B1:B8")!, today: TODAY },
      { type: "fill", sheet: 0, src: parseRange("C1")!, to: parseRange("C1:C3")!, today: TODAY },
      { type: "fill", sheet: 0, src: parseRange("D1")!, to: parseRange("D1:D3")!, today: TODAY },
      { type: "fill", sheet: 0, src: parseRange("E1")!, to: parseRange("E1:E3")!, today: TODAY },
      { type: "fill", sheet: 0, src: parseRange("F1")!, to: parseRange("F1:F3")!, today: TODAY },
    );
    expect(val(wb, "A5")).toBe(5);
    expect(val(wb, "B2")).toBe("Tuesday");
    expect(val(wb, "B8")).toBe("Monday");
    expect(val(wb, "C3")).toBe("Mar");
    expect(shown(wb, "D3")).toBe("16/11/2026");
    expect(val(wb, "E3")).toBe("Item 3");
    expect(val(wb, "F3")).toBe(5);
  });
  it("fill up and right", () => {
    let wb = book({ C5: "10", C6: "20", D1: "=A1" });
    wb = run(wb, { type: "fill", sheet: 0, src: parseRange("C5:C6")!, to: parseRange("C3:C6")!, today: TODAY }, { type: "fill", sheet: 0, src: parseRange("D1")!, to: parseRange("D1:F1")!, today: TODAY });
    expect(val(wb, "C3")).toBe(-10);
    expect(formulaBarText(wb, 0, 0, 5)).toBe("=C1");
  });
  it("sort keeps rows together and re-points each row's formulas", () => {
    let wb = run(orders(), { type: "fill", sheet: 0, src: parseRange("E2")!, to: parseRange("E2:E4")!, today: TODAY });
    wb = run(wb, { type: "sort", sheet: 0, range: parseRange("A1:E4")!, keys: [{ col: 4, dir: "desc" }], header: true, today: TODAY });
    expect(val(wb, "B2")).toBe("Kent Bakery");
    expect(formulaBarText(wb, 0, 1, 4)).toBe("=C2*D2");
    expect(val(wb, "E2")).toBe(284);
    wb = run(wb, { type: "sort", sheet: 0, range: parseRange("A1:E4")!, keys: [{ col: 1, dir: "asc" }], header: true, today: TODAY });
    expect([val(wb, "B2"), val(wb, "B3"), val(wb, "B4")]).toEqual(["Bright Cafe", "Harlow Foods", "Kent Bakery"]);
  });
  it("filter hides rows and keeps them (v1 SortFilterLab)", () => {
    let wb = orders();
    wb = run(wb, { type: "autoFilter", sheet: 0, range: parseRange("A1:E4")! }, { type: "filterCol", sheet: 0, col: 1, crit: { kind: "values", values: ["Bright Cafe"] }, today: TODAY });
    expect(wb.sheets[0].filter!.hidden).toEqual([1, 3]);
    expect(val(wb, "B2")).toBe("Harlow Foods");
    wb = run(wb, { type: "filterCol", sheet: 0, col: 2, crit: { kind: "number", op: ">", a: 10 }, today: TODAY });
    expect(wb.sheets[0].filter!.hidden).toEqual([1, 2, 3]);
    wb = run(wb, { type: "filterCol", sheet: 0, col: 1, crit: null, today: TODAY }, { type: "filterCol", sheet: 0, col: 2, crit: null, today: TODAY });
    expect(wb.sheets[0].filter!.hidden).toEqual([]);
  });
  it("insert and delete rows move cells and fix formulas everywhere", () => {
    let wb = book({ A1: "1", A2: "2", A3: "3", A4: "=SUM(A1:A3)" }, ["Sheet1", "Sheet2"]);
    wb = typed({ A1: "=Sheet1!A3" }, 1)(wb);
    wb = run(wb, { type: "insert", sheet: 0, axis: "row", at: 1, count: 1 });
    expect(val(wb, "A3")).toBe(2);
    expect(formulaBarText(wb, 0, 4, 0)).toBe("=SUM(A1:A4)");
    expect(formulaBarText(wb, 1, 0, 0)).toBe("=Sheet1!A4");
    wb = run(wb, { type: "delete", sheet: 0, axis: "row", at: 3, count: 1 });
    expect(formulaBarText(wb, 1, 0, 0)).toBe("=#REF!");
    expect(val(wb, "A4")).toBe(3);
    wb = run(wb, { type: "insert", sheet: 0, axis: "col", at: 0, count: 1 });
    expect(formulaBarText(wb, 0, 3, 1)).toBe("=SUM(B1:B3)");
  });
  it("copy, cut and paste", () => {
    let wb = orders();
    const clip = copyRange(wb, 0, parseRange("E2")!, false, TODAY);
    expect(clip.text).toBe("£54.00");
    wb = run(wb, { type: "paste", sheet: 0, target: parseRange("E3:E4")!, clip, mode: "all", today: TODAY });
    expect(formulaBarText(wb, 0, 3, 4)).toBe("=C4*D4");
    const cut = copyRange(wb, 0, parseRange("C2:C4")!, true, TODAY);
    wb = run(wb, { type: "paste", sheet: 0, target: parseRange("G2")!, clip: cut, mode: "all", today: TODAY });
    expect(val(wb, "C2")).toBeNull();
    expect(formulaBarText(wb, 0, 1, 4)).toBe("=G2*D2");
    expect(val(wb, "E2")).toBe(54);
    const v = copyRange(wb, 0, parseRange("E2")!, false, TODAY);
    wb = run(wb, { type: "paste", sheet: 0, target: parseRange("H2")!, clip: v, mode: "values", today: TODAY });
    expect(formulaBarText(wb, 0, 1, 7)).toBe("54");
  });
  it("number formats, decimals and money auto-format for formulas", () => {
    let wb = book({ A1: "389.5", A2: "452", A3: "=(A2-A1)/A1" });
    wb = run(wb, { type: "style", sheet: 0, ranges: [parseRange("A3")!], patch: { fmt: { type: "percent", dp: 0 } } });
    expect(shown(wb, "A3")).toBe("16%");
    wb = run(wb, { type: "decimals", sheet: 0, ranges: [parseRange("A3")!], delta: 1, today: TODAY });
    expect(shown(wb, "A3")).toBe("16.0%");
    wb = run(wb, { type: "style", sheet: 0, ranges: [parseRange("A1:A2")!], patch: { fmt: { type: "currency", dp: 2 } } });
    expect(shown(wb, "A1")).toBe("£389.50");
    expect(effectiveFmt(wb, 0, 2, 0)?.type).toBe("percent");
  });
  it("remove duplicates keeps the first of each", () => {
    let wb = book({ A1: "Order", B1: "Supplier", A2: "4420", B2: "Fenwick", A3: "4431", B3: "Ashby", A4: "4431", B4: "Ashby", A5: "4442", B5: "Ashby" });
    wb = run(wb, { type: "removeDuplicates", sheet: 0, range: parseRange("A1:B5")!, cols: [0, 1], header: true, today: TODAY });
    expect([val(wb, "A2"), val(wb, "A3"), val(wb, "A4"), val(wb, "A5")]).toEqual([4420, 4431, 4442, null]);
  });
  it("sheets: add, rename (with Excel's rules), move, delete", () => {
    let wb = newWorkbook();
    wb = run(wb, { type: "addSheet" }, { type: "renameSheet", sheet: 1, name: "December" }, { type: "addSheet" });
    expect(wb.sheets.map((s) => s.name)).toEqual(["Sheet1", "December", "Sheet3"]);
    wb = run(wb, { type: "renameSheet", sheet: 2, name: "december" });
    expect(wb.sheets[2].name).toBe("Sheet3");
    wb = run(wb, { type: "moveSheet", sheet: 2, to: 0 });
    expect(wb.sheets.map((s) => s.name)).toEqual(["Sheet3", "Sheet1", "December"]);
  });
  it("workbookOut gives checks a plain picture", () => {
    let wb = run(orders(), { type: "fill", sheet: 0, src: parseRange("E2")!, to: parseRange("E2:E4")!, today: TODAY });
    wb = run(wb, { type: "chart", sheet: 0, chart: { id: "c1", kind: "column", range: parseRange("B1:C4")!, title: "Qty", x: 0, y: 0, w: 400, h: 240, legend: "bottom", style: 1 } });
    const out = workbookOut(wb, TODAY);
    expect(out.sheets[0].cells.E3).toMatchObject({ raw: "=C3*D3", formula: "=C3*D3", value: 108, text: "£108.00", format: "£#,##0.00" });
    expect(out.sheets[0].used).toBe("A1:E4");
    expect(out.sheets[0].charts[0]).toMatchObject({ categories: ["Harlow Foods", "Bright Cafe", "Kent Bakery"], series: [{ name: "Qty", values: [12, 6, 20] }] });
  });
});

describe("Northfield's delivery sheets", () => {
  /* Tester feedback (12-2026): "Short by" read as a typo, and "Expected" /
   * "Received" did not say they hold numbers, so a date and a name went in. */
  it("have headings that say what goes under them", async () => {
    const { northfieldBooks } = await import("./books");
    const books = northfieldBooks();
    const head = (path: string) => {
      const out = workbookOut(books[path], TODAY).sheets[0];
      return Object.entries(out.cells)
        .filter(([k]) => /^[A-Z]+1$/.test(k))
        .map(([, c]) => c.value);
    };
    const log = head("Documents/Deliveries/Delivery log.xlsx");
    expect(log).toEqual(["Date", "Delivery note", "Supplier", "Item", "Number expected", "Number received", "Number missing", "Status", "Value"]);
    expect(head("Documents/Deliveries/Delivery report.xlsx")).toEqual(["Date", "Delivery note", "Supplier", "Item", "Number expected", "Number received", "Number missing", "Checked by"]);
    for (const h of [...log]) expect(String(h)).not.toMatch(/^(Expected|Received|Short by)$/);
    // The numbers under them are real numbers, and Number missing works itself out.
    const out = workbookOut(books["Documents/Deliveries/Delivery log.xlsx"], TODAY).sheets[0];
    expect(out.cells.E5).toMatchObject({ value: 12 });
    expect(out.cells.F5).toMatchObject({ value: 10 });
    expect(out.cells.G5).toMatchObject({ formula: "=E5-F5", value: 2 });
  });
});
