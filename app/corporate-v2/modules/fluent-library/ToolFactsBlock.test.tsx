import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { checkedOn, factsFor } from "@/app/ai-fluent/toolFacts";
import ToolFactsBlock, { OPEN_MAX_LINES, showsOpen } from "./ToolFactsBlock";

/* A tool block with one topic shows its lines open, so the screen is never
 * a single closed row; "can" keeps its six rows; two topics keep folds
 * unless the topic is one of the short open ones. A one-topic block with
 * more than four lines for one tool keeps its folds, so the open list stays
 * about a phone screen long. */

describe("ToolFactsBlock: which topics show open", () => {
  it("opens the only topic of a block", () => {
    expect(showsOpen(["files"], "files", 3)).toBe(true);
    expect(showsOpen(["mail"], "mail", 3)).toBe(true);
    expect(showsOpen(["sheets"], "sheets", 3)).toBe(true);
  });

  it("keeps the six things as rows, even alone", () => {
    expect(showsOpen(["can"], "can", 3)).toBe(false);
    expect(showsOpen(["version", "can"], "can", 3)).toBe(false);
  });

  it("keeps folds when a block has two topics, apart from the short open ones", () => {
    expect(showsOpen(["finance", "sheets"], "finance", 3)).toBe(false);
    expect(showsOpen(["finance", "sheets"], "sheets", 3)).toBe(false);
    expect(showsOpen(["version", "can"], "version", 3)).toBe(true);
    expect(showsOpen(["drawings", "files"], "drawings", 3)).toBe(true);
  });

  it("keeps folds when one tool has more than four lines on the only topic", () => {
    expect(OPEN_MAX_LINES).toBe(4);
    expect(showsOpen(["sheets"], "sheets", 4)).toBe(true);
    expect(showsOpen(["sheets"], "sheets", 5)).toBe(false);
    expect(showsOpen(["handover"], "handover", 9)).toBe(false);
    /* the short open topics stay open whatever their length */
    expect(showsOpen(["drawings"], "drawings", 5)).toBe(true);
  });

  it("shows a four-line topic open (Copilot on spreadsheets)", () => {
    expect(factsFor("copilot", ["sheets"])).toHaveLength(4);
    const html = renderToStaticMarkup(<ToolFactsBlock topics={["sheets"]} tool="copilot" />);
    expect(html).toContain("tfx-open");
    expect(html).not.toContain("tfx-fold");
  });

  it("renders a one-topic block with every line's detail visible and nothing hidden", () => {
    const html = renderToStaticMarkup(<ToolFactsBlock topics={["files"]} tool="copilot" />);
    const facts = factsFor("copilot", ["files"]);
    expect(facts.length).toBeGreaterThan(0);
    for (const f of facts) expect(html).toContain(f.feature.replace(/'/g, "&#x27;"));
    expect(html).toContain("tfx-open");
    expect(html).not.toContain("tfx-fold");
    expect(html).not.toMatch(/\shidden(=|\s|>)/);
  });

  it("renders a two-topic block with closed rows", () => {
    const html = renderToStaticMarkup(<ToolFactsBlock topics={["finance", "sheets"]} tool="copilot" />);
    expect(html).toContain("tfx-fold");
    expect(html).toMatch(/aria-expanded="false"/);
  });
});

describe("ToolFactsBlock: the footer", () => {
  it("dates the check by the oldest line on screen", () => {
    const html = renderToStaticMarkup(<ToolFactsBlock topics={["mail"]} tool="chatgpt" />);
    expect(html).toContain(`Checked ${checkedOn(factsFor("chatgpt", ["mail"]))} on each maker`);
  });
});
