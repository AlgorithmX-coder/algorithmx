import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import type { CheckRunDoc } from "@/app/ai-cleared/engine/types";
import { DocBody } from "./CheckRunPractice";

/* On a phone the sheet stacks each row as label and value, so every figure
 * in a row can be read without scrolling sideways. Each cell carries its
 * column name for that, and the first cell keeps the pick button. */

const doc: CheckRunDoc = {
  id: "reply",
  tab: "The comparison",
  kind: "reply",
  title: "The comparison",
  table: {
    columns: ["Supplier", "Quoted", "12 months ex VAT"],
    rows: [
      { key: "c-a", cells: ["Alder Ltd", "£10 a week", "£520"] },
      { key: "c-b", cells: ["Birch Ltd", "£12 a week", "£624"] },
    ],
  },
};

const html = (live: boolean) => renderToStaticMarkup(<DocBody d={doc} fill={(x) => x} live={live} marks={{}} onPick={() => {}} />);

describe("check-run sheet on a phone", () => {
  it("labels every cell with its column", () => {
    const out = html(false);
    for (const c of doc.table!.columns) expect(out.split(`data-label="${c}"`).length - 1, c).toBe(doc.table!.rows.length);
  });

  it("keeps the pick button in the first cell of each row when the check is live", () => {
    const out = html(true);
    expect(out.match(/<td data-label="Supplier"><button type="button" class="fck-rowpick"/g)).toHaveLength(2);
    expect(html(false)).not.toContain("fck-rowpick");
  });

  it("stacks rows only when the sheet itself is narrow", () => {
    const css = readFileSync(join(__dirname, "checkrun.css"), "utf8");
    expect(css).toMatch(/\.fck-sheet \{ container-type: inline-size; \}/);
    expect(css).toMatch(/@container \(max-width: 480px\)/);
    expect(css).toMatch(/content: attr\(data-label\)/);
    /* the stacked rule comes after the nowrap first cell, so it wins */
    expect(css.indexOf("@container (max-width: 480px)")).toBeGreaterThan(css.indexOf(".fck-sheet td:first-child { white-space: nowrap; }"));
  });
});
