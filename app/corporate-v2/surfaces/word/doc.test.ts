import { describe, expect, it } from "vitest";
import { countLabel, fitZoom, paginate, plain, reflows, REFLOW_BELOW, splitSentences, wordCount } from "./doc";

describe("splitSentences", () => {
  it("splits on full stops followed by a capital", () => {
    expect(splitSentences("INV-3151 is within terms. Halcyon pays on the 25th as a rule and has done so for two years. No action.")).toEqual([
      "INV-3151 is within terms.",
      "Halcyon pays on the 25th as a rule and has done so for two years.",
      "No action.",
    ]);
  });

  it("keeps money, codes and decimals whole", () => {
    expect(splitSentences("Total outstanding is £82,870 across four clients. Over-60-day debt is £69,900.")).toEqual([
      "Total outstanding is £82,870 across four clients.",
      "Over-60-day debt is £69,900.",
    ]);
    expect(splitSentences("Growth was 9.6% this year.")).toEqual(["Growth was 9.6% this year."]);
  });

  it("does not end a sentence at e.g. or a title", () => {
    expect(splitSentences("Use a field, e.g. Name, for this. Then ask Dr. Patel.")).toEqual(["Use a field, e.g. Name, for this.", "Then ask Dr. Patel."]);
  });

  it("splits after a question mark and before a number or pound sign", () => {
    expect(splitSentences("Anything else? No. Thanks all.")).toEqual(["Anything else?", "No.", "Thanks all."]);
    expect(splitSentences("It fell. £9,200 came in.")).toEqual(["It fell.", "£9,200 came in."]);
  });

  it("gives the paragraph back when joined", () => {
    const p = "Two invoices were issued in July. Two statements have gone out and neither drew a reply. There is no dispute on record.";
    expect(splitSentences(p).join(" ")).toBe(p);
  });

  it("handles empty text", () => {
    expect(splitSentences("  ")).toEqual([]);
  });
});

describe("word count", () => {
  it("counts words and ignores bold marks", () => {
    expect(wordCount([{ id: "a", text: "**Two decisions** today" }, { id: "b", text: "  " }, { id: "c", text: "£42,300, 61 days" }])).toBe(6);
    expect(plain("**Flag**: held")).toBe("Flag: held");
  });

  it("labels like the status bar", () => {
    expect(countLabel(1)).toBe("1 word");
    expect(countLabel(1234)).toBe("1,234 words");
  });
});

describe("paginate", () => {
  it("starts a new page when a paragraph would run past the bottom", () => {
    const spans = [
      { top: 0, bottom: 400 },
      { top: 400, bottom: 800 },
      { top: 800, bottom: 1000 },
      { top: 1000, bottom: 1100 },
    ];
    expect(paginate(spans, 900)).toEqual([0, 0, 1, 1]);
  });

  it("lets an over-tall paragraph run on rather than loop", () => {
    expect(paginate([{ top: 0, bottom: 2000 }, { top: 2000, bottom: 2100 }], 900)).toEqual([0, 1]);
  });

  it("copes with no paragraphs", () => {
    expect(paginate([], 900)).toEqual([]);
  });
});

describe("fitZoom", () => {
  it("fits the page and never goes above 100%", () => {
    expect(fitZoom(2000, 794)).toBe(1);
    expect(fitZoom(600, 794)).toBe(0.69);
    expect(fitZoom(0, 794)).toBe(1);
  });
});

describe("reflows (Mobile View on a phone)", () => {
  it("reflows a fitted document in a canvas as narrow as a phone", () => {
    expect(reflows(340, "fit")).toBe(true);
    expect(reflows(340, undefined)).toBe(true);
    expect(reflows(REFLOW_BELOW - 1, "fit")).toBe(true);
  });

  it("keeps pages on anything wider, at a fixed zoom, and before the canvas is measured", () => {
    expect(reflows(REFLOW_BELOW, "fit")).toBe(false);
    expect(reflows(900, "fit")).toBe(false);
    expect(reflows(340, 0.5)).toBe(false);
    expect(reflows(0, "fit")).toBe(false);
  });

  it("is used because a fitted page there would put 12 pt text at 11px or less", () => {
    expect(16 * fitZoom(REFLOW_BELOW - 1, 794)).toBeLessThan(11.1);
  });
});
