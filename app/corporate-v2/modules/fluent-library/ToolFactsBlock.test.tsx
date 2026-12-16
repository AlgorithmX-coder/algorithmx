import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import ToolFactsBlock, { showsOpen } from "./ToolFactsBlock";

/* A tool block with one topic shows its lines open, so the screen is never
 * a single closed row; "can" keeps its six rows; two topics keep folds
 * unless the topic is one of the short open ones. */

describe("ToolFactsBlock: which topics show open", () => {
  it("opens the only topic of a block", () => {
    expect(showsOpen(["files"], "files")).toBe(true);
    expect(showsOpen(["mail"], "mail")).toBe(true);
    expect(showsOpen(["sheets"], "sheets")).toBe(true);
  });

  it("keeps the six things as rows, even alone", () => {
    expect(showsOpen(["can"], "can")).toBe(false);
    expect(showsOpen(["version", "can"], "can")).toBe(false);
  });

  it("keeps folds when a block has two topics, apart from the short open ones", () => {
    expect(showsOpen(["finance", "sheets"], "finance")).toBe(false);
    expect(showsOpen(["finance", "sheets"], "sheets")).toBe(false);
    expect(showsOpen(["version", "can"], "version")).toBe(true);
    expect(showsOpen(["drawings", "files"], "drawings")).toBe(true);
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
