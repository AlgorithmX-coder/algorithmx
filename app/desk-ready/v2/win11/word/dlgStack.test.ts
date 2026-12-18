import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/* Word's boxes (AutoSave, Date and Time, Table...) sit beside their shade,
 * not inside it. The box must stack above the shade, or OK cannot be clicked. */
const z = (css: string, sel: string) => Number(new RegExp(`\\.w11 \\.${sel} \\{[^}]*?z-index:\\s*(\\d+)`).exec(css)?.[1] ?? NaN);

describe("Word's boxes take their clicks", () => {
  it("the box stacks above its shade", () => {
    const word = readFileSync(join(__dirname, "word.css"), "utf8");
    const excel = readFileSync(join(__dirname, "..", "excel", "excel.css"), "utf8");
    expect(z(word, "wd-dlg")).toBeGreaterThan(z(excel, "xl-dlg-back"));
  });
});
