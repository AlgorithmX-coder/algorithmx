import { describe, expect, it } from "vitest";
import { pasteFrom } from "./outsideClip";
import { createController, freshState } from "./controller";
import { findByPath } from "./fs";
import { northfieldFs } from "./seed";
import type { SimState } from "./types";

describe("Ctrl+V: the real clipboard or the practice one", () => {
  it("48 copied outside the practice computer, nothing copied inside it: the 48 is pasted", () => {
    expect(pasteFrom({ real: "48", practice: null, practiceAt: 0, outsideAt: 0 })).toBe("outside");
  });
  it("copied outside after a copy inside: the newer outside text wins", () => {
    expect(pasteFrom({ real: "48", practice: "Napkins\t95", practiceAt: 100, outsideAt: 200 })).toBe("outside");
  });
  it("copied inside after the outside copy: the practice copy wins, as on a real computer", () => {
    expect(pasteFrom({ real: "something older", practice: "=SUM(B2:B9)", practiceAt: 300, outsideAt: 200 })).toBe("practice");
  });
  it("the same text on both: the practice copy, so Excel keeps its formulas and formats", () => {
    expect(pasteFrom({ real: "Napkins\t95\r\n", practice: "Napkins\t95", practiceAt: 100, outsideAt: 200 })).toBe("practice");
  });
  it("nothing on the real clipboard: the practice copy, as before", () => {
    expect(pasteFrom({ real: "", practice: "35", practiceAt: 0, outsideAt: 500 })).toBe("practice");
    expect(pasteFrom({ real: "  ", practice: null, practiceAt: 0, outsideAt: 500 })).toBe("practice");
  });

  it("outside text pasted into a cell goes in as if typed: 48 in B10 is the number 48", () => {
    let s: SimState = freshState({ fs: northfieldFs(), open: [], desktopIcons: [] });
    const ctl = createController(
      () => s,
      (fn) => {
        s = fn(s);
      },
      () => {},
      () => new Date(2026, 10, 30, 10, 0).getTime(),
    );
    const id = ctl.excel.openFile(findByPath(s.fs, "Documents/Stock/Stock November.xlsx")!.id)!;
    ctl.excel.nameBox(id, "B10");
    ctl.excel.pasteText(id, "48");
    expect(ctl.excel.workbook(id)!.sheets[0].cells.B10.value).toBe(48);
    expect(s.clip).toEqual({ kind: "text", text: "48" });
  });
});
