import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

/* The one-pager PDF, drawn in Node with the real jsPDF. Saving is replaced by
 * capturing the document, and the creation date and file id are fixed, so
 * the same answers always make the same bytes. Module 1's PDF is pinned: a
 * change to the drawing code for later extensions must not move it. */

const made: { doc: import("jspdf").jsPDF; name: string }[] = [];

vi.mock("jspdf", async () => {
  const real = await vi.importActual<typeof import("jspdf")>("jspdf");
  class Pinned extends real.jsPDF {
    constructor(...args: ConstructorParameters<typeof real.jsPDF>) {
      super(...args);
      this.setCreationDate(new Date(Date.UTC(2026, 11, 29, 9, 0, 0)));
      this.setFileId("00000000000000000000000000000000");
      /* jsPDF puts save on each instance, so it is replaced here: nothing is written to disk. */
      (this as unknown as { save: (name: string) => void }).save = (name: string) => { made.push({ doc: this, name }); };
    }
  }
  return { ...real, jsPDF: Pinned, default: Pinned };
});

import { jsPDF } from "jspdf";
import { downloadOnePagerPdf, drawOnePager, pdfSafe } from "./extensionPdf";
import { buildOnePager } from "../extensions/marking";
import { EXTENSIONS } from "../extensions";
import { rightAnswers } from "../extensions/testAnswers";
import module01 from "../extensions/module01";

const OPTS = (n: number) => ({
  kicker: `Cyber Pro \u00b7 Module ${n} Extension`,
  footer: "A practice exercise from Cyber Pro by AlgorithmX. The organisation is made up for the exercise.",
  fileName: `module-${n}`,
  preparedOn: "29 December 2026",
});

const blank = () => new jsPDF({ unit: "mm", format: "a4" });

async function pdfFor(ext: typeof module01, answers = rightAnswers(ext)) {
  made.length = 0;
  await downloadOnePagerPdf(buildOnePager(ext, answers), OPTS(ext.module));
  expect(made).toHaveLength(1);
  return made[0];
}

/* Right answers, but where a field accepts several, the one with the longest wording, and a long opening. */
function longestAnswers(ext: typeof module01) {
  const opening = "The biggest problem is the one the whole team can see every day, and it needs fixing first, this week, before anything else on this page. ".repeat(3).trim();
  const out = rightAnswers(ext, opening);
  for (const t of ext.tasks) {
    if (t.kind !== "classify") continue;
    out[t.id] = Object.fromEntries(t.items.map((i) => [i.id, Object.fromEntries(t.fields.map((f) => {
      const words = (id: string) => { const o = f.options.find((x) => x.id === id); return (o?.short ?? o?.label ?? "").length; };
      return [f.id, [...i.accept[f.id]].sort((a, b) => words(b) - words(a))[0]];
    }))]));
  }
  return out;
}

describe("the one-pager PDF", () => {
  it("keeps Module 1's PDF exactly as it was", async () => {
    const { doc, name } = await pdfFor(module01);
    expect(name).toBe("module-1.pdf");
    const out = doc.output();
    expect(doc.getNumberOfPages()).toBe(1);
    // Pinned again on 2026-12-30, when the opening moved to the top of the page.
    expect(createHash("sha256").update(out).digest("hex")).toMatchSnapshot();
  });

  for (const ext of EXTENSIONS.values()) {
    it(`fits Module ${ext.module}'s one-pager on one A4 page`, async () => {
      const { doc } = await pdfFor(ext);
      expect(doc.getNumberOfPages()).toBe(1);
      // The content ends clear of the footer at 284 mm, even with the longest choices and a full opening.
      const long = longestAnswers(ext);
      const y = drawOnePager(new jsPDF({ unit: "mm", format: "a4" }), buildOnePager(ext, long), OPTS(ext.module), blank);
      expect(y).toBeLessThan(276);
    });
  }

  for (const ext of EXTENSIONS.values()) {
    if (!ext.deliverable.tables?.length) continue;
    it(`keeps every table cell in Module ${ext.module}'s one-pager inside its own column`, () => {
      const doc = new jsPDF({ unit: "mm", format: "a4" });
      const drawn: { x: number; width: number; size: number; line: string }[] = [];
      const text = doc.text.bind(doc);
      // Record where each line is drawn and how wide it is in the font it is drawn in.
      (doc as unknown as { text: typeof doc.text }).text = ((t: string | string[], x: number, y: number, o?: object) => {
        const space = (o as { charSpace?: number } | undefined)?.charSpace ?? 0;
        for (const line of Array.isArray(t) ? t : [t]) drawn.push({ x, width: doc.getTextWidth(line) + space * line.length, size: doc.getFontSize(), line });
        return text(t, x, y, o);
      }) as typeof doc.text;
      drawOnePager(doc, buildOnePager(ext, longestAnswers(ext)), OPTS(ext.module), blank);
      // Table cells are 9.5pt, or that scaled with the page (the opening, drawn at x = 24, is 10.5pt at full size): a cell starting at a column's left edge ends before the next column starts.
      const k = drawn.find((d) => d.x === 24 && d.size !== 7.5)!.size / 10.5;
      const cells = drawn.filter((d) => Math.abs(d.size - 9.5 * k) < 0.001);
      expect(cells.length).toBeGreaterThan(0);
      const starts = [...new Set(cells.map((c) => c.x))].sort((a, b) => a - b);
      for (const c of cells) {
        const next = starts.find((x) => x > c.x) ?? 210 - 18;
        expect(c.x + c.width, `cell at x=${c.x}`).toBeLessThanOrEqual(next - 1);
      }
      // Column headings are 7.5pt capitals with letter spacing, and end before the next column too.
      const heads = new Set(buildOnePager(ext, longestAnswers(ext)).tables.flatMap((tb) => tb.columns.map((c) => pdfSafe(c).toUpperCase())));
      const drawnHeads = drawn.filter((d) => d.size === 7.5 && heads.has(d.line));
      expect(drawnHeads.length).toBeGreaterThan(0);
      for (const h of drawnHeads) {
        const next = starts.find((x) => x > h.x) ?? 210 - 18;
        expect(h.x + h.width, `heading "${h.line}" at x=${h.x}`).toBeLessThanOrEqual(next - 1);
      }
    });
  }

  it("puts the opening first, under its heading, above everything it opens, on the page and in the PDF", () => {
    for (const ext of EXTENSIONS.values()) {
      const doc = blank();
      const at: { y: number; line: string }[] = [];
      const text = doc.text.bind(doc);
      (doc as unknown as { text: typeof doc.text }).text = ((t: string | string[], x: number, y: number, o?: object) => {
        for (const line of Array.isArray(t) ? t : [t]) at.push({ y, line });
        return text(t, x, y, o);
      }) as typeof doc.text;
      const sheet = buildOnePager(ext, rightAnswers(ext, "The opening the learner wrote."));
      expect(sheet.openingHead).toBe(ext.module === 21 ? "Cover summary" : "Opening");
      drawOnePager(doc, sheet, OPTS(ext.module), blank);
      const y = (line: string) => at.find((a) => a.line === line)?.y ?? -1;
      const opening = y("The opening the learner wrote.");
      expect(y(sheet.openingHead.toUpperCase())).toBeLessThan(opening);
      const below = [...sheet.tables.map((t) => t.heading), ...sheet.sections.map((s) => s.heading)].map((h) => pdfSafe(h));
      for (const h of [...below, "POINTS TO REMEMBER"]) expect(y(h), `Module ${ext.module}: ${h}`).toBeGreaterThan(opening);
    }
  });

  it("stays on one page, clear of the footer, with the longest opening the box takes", () => {
    const opening = "The biggest problem is one that everybody in the building can see every single day. ".repeat(15).slice(0, 1200);
    for (const ext of EXTENSIONS.values()) {
      const doc = blank();
      const y = drawOnePager(doc, buildOnePager(ext, { ...longestAnswers(ext), [ext.deliverable.opening]: { text: opening, compared: true } }), OPTS(ext.module), blank);
      expect(y, `Module ${ext.module}`).toBeLessThan(276);
      expect(doc.getNumberOfPages()).toBe(1);
    }
  });

  it("folds typed text onto the built-in font", () => {
    expect(pdfSafe("\u201cHi\u201d \u2013 it\u2019s\u2026")).toBe("\"Hi\" - it's...");
  });
});
