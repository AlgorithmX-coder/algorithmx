import { describe, expect, it } from "vitest";
import { docTotals, isPaperContent, money, paperText, readPaper, totals, writePaper, type PaperDoc } from "./paper";

const party = { name: "Harlow Packaging Ltd", lines: ["Unit 9, Canal Business Park", "Leicester LE4 0XA"] };

describe("paperwork", () => {
  it("adds up to the penny", () => {
    expect(totals([{ desc: "Pallet wrap", qty: 12, price: 48 }])).toEqual({ lineNet: [57600], net: 57600, vat: 11520, gross: 69120 });
    expect(totals([{ desc: "Cups", qty: 30, price: 18.5 }])).toMatchObject({ net: 55500, vat: 11100, gross: 66600 });
    /* 0.1 + 0.2 style slips never show */
    expect(totals([{ desc: "x", qty: 3, price: 0.1 }]).net).toBe(30);
  });

  it("works VAT out per rate (flour is zero-rated)", () => {
    const t = totals([
      { desc: "Flour", qty: 40, price: 14.2, vat: 0 },
      { desc: "Sacks trolley hire", qty: 1, price: 12.5 },
    ]);
    expect(t).toEqual({ lineNet: [56800, 1250], net: 58050, vat: 250, gross: 58300 });
  });

  it("formats money the British way", () => {
    expect(money(69120)).toBe("£691.20");
    expect(money(123456)).toBe("£1,234.56");
    expect(money(-11520)).toBe("-£115.20");
  });

  it("reads back what it writes, and nothing else", () => {
    const d: PaperDoc = { kind: "invoice", no: "HP-2291", date: "10/11/2026", from: party, to: { name: "Northfield Supplies", lines: [] }, lines: [{ desc: "Pallet wrap", qty: 12, price: 48 }], po: "3307", vat: 20, terms: "30 days", due: "10/12/2026", bank: { bank: "Midshire Bank", name: "Harlow Packaging Ltd", sort: "30-94-57", account: "21748390" } };
    const c = writePaper(d);
    expect(isPaperContent(c)).toBe(true);
    expect(readPaper(c)).toEqual(d);
    expect(readPaper("hello")).toBeNull();
    expect(readPaper('{"app":"practice-paper",')).toBeNull();
    expect(docTotals(d)?.gross).toBe(69120);
    expect(paperText(d)).toContain("£691.20");
  });
});
