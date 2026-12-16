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

const html = (live: boolean, marks: Record<string, string> = {}) =>
  renderToStaticMarkup(<DocBody d={doc} fill={(x) => x} live={live} marks={marks} onPick={() => {}} />);

/* No DOM in these tests: DocBody has no hooks, so its element tree can be
 * walked directly. click() finds the nth element matching the test, then
 * runs onClick on it and each ancestor in turn, inner first, stopping where
 * a handler calls stopPropagation: the same order a real click bubbles. */
type El = { type: unknown; props: Record<string, unknown> & { children?: unknown } };
const isEl = (x: unknown): x is El => !!x && typeof x === "object" && "props" in x;
const kids = (e: El): El[] => [e.props.children].flat(Infinity).filter(isEl);
const tree = (live: boolean, marks: Record<string, string>, picks: string[]) =>
  DocBody({ d: doc, fill: (x) => x, live, marks, onPick: (k) => picks.push(k) }) as unknown as El;
function paths(e: El, test: (e: El) => boolean, path: El[] = [], out: El[][] = []): El[][] {
  const here = [...path, e];
  if (test(e)) out.push(here);
  for (const c of kids(e)) paths(c, test, here, out);
  return out;
}
function click(root: El, test: (e: El) => boolean, nth: number) {
  const path = paths(root, test)[nth];
  expect(path, "target found").toBeDefined();
  let stopped = false;
  const ev = { stopPropagation: () => (stopped = true) };
  for (const e of [...path].reverse()) {
    const h = e.props.onClick as ((ev: unknown) => void) | undefined;
    if (h && !e.props.disabled) h(ev);
    if (stopped) break;
  }
}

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

  it("picks the row when any cell is clicked, once", () => {
    const picks: string[] = [];
    const t = tree(true, {}, picks);
    click(t, (e) => e.type === "td" && e.props["data-label"] === "12 months ex VAT", 1);
    expect(picks).toEqual(["c-b"]);
    click(t, (e) => e.type === "td" && e.props["data-label"] === "Quoted", 0);
    expect(picks).toEqual(["c-b", "c-a"]);
  });

  it("counts a click on the pick button once", () => {
    const picks: string[] = [];
    click(tree(true, {}, picks), (e) => e.type === "button", 0);
    expect(picks).toEqual(["c-a"]);
  });

  it("does nothing on a row already marked, or on a sheet that is not live", () => {
    const picks: string[] = [];
    const marked = tree(true, { "c-a": "wrong" }, picks);
    click(marked, (e) => e.type === "td" && e.props["data-label"] === "12 months ex VAT", 0);
    expect(picks).toEqual([]);
    expect(html(true, { "c-a": "wrong" })).toMatch(/<tr data-state="wrong">/);
    click(tree(false, {}, picks), (e) => e.type === "td" && e.props["data-label"] === "12 months ex VAT", 0);
    expect(picks).toEqual([]);
    /* not live: no pointer row, so text can be selected as usual */
    expect(html(false)).not.toContain("data-live");
    expect(html(true).match(/<tr data-state="" data-live="1">/g)).toHaveLength(2);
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
