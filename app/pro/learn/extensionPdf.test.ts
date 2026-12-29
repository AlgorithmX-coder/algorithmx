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

import { downloadOnePagerPdf, pdfSafe } from "./extensionPdf";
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

async function pdfFor(ext: typeof module01, answers = rightAnswers(ext)) {
  made.length = 0;
  await downloadOnePagerPdf(buildOnePager(ext, answers), OPTS(ext.module));
  expect(made).toHaveLength(1);
  return made[0];
}

describe("the one-pager PDF", () => {
  it("keeps Module 1's PDF exactly as it was", async () => {
    const { doc, name } = await pdfFor(module01);
    expect(name).toBe("module-1.pdf");
    const out = doc.output();
    expect(doc.getNumberOfPages()).toBe(1);
    // Pinned on 2026-12-29, before the drawing code was generalised.
    expect(createHash("sha256").update(out).digest("hex")).toMatchSnapshot();
  });

  for (const ext of EXTENSIONS.values()) {
    it(`fits Module ${ext.module}'s one-pager on one A4 page`, async () => {
      const { doc } = await pdfFor(ext);
      expect(doc.getNumberOfPages()).toBe(1);
    });
  }

  it("folds typed text onto the built-in font", () => {
    expect(pdfSafe("\u201cHi\u201d \u2013 it\u2019s\u2026")).toBe("\"Hi\" - it's...");
  });
});
