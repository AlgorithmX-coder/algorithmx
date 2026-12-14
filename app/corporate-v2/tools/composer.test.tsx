import { describe, expect, it, vi } from "vitest";

/* Gemini loads its typeface through next/font, which only runs under Next. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
import { renderToStaticMarkup } from "react-dom/server";
import { ToolApp } from "./index";
import { fitHeight } from "./shared";

const TOOLS = ["copilot", "chatgpt", "claude", "gemini"] as const;
const ATTACHMENT = { title: "Supplier statement.pdf", kind: "PDF" };

function draw(tool: (typeof TOOLS)[number], extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    <ToolApp tool={tool} tier="enterprise" firmName="Marlow Fenwick LLP" learnerName="Hannah Cole" messages={[]} draft="" onDraftChange={() => undefined} onSend={() => undefined} canSend={false} {...extra} />,
  );
}

describe("fitHeight: how tall the composer's text box is", () => {
  it("fits the text when it is under the cap", () => {
    expect(fitHeight(72, 216, 0, 48)).toEqual({ height: 72, scroll: false });
  });
  it("stops at the cap and scrolls inside", () => {
    expect(fitHeight(400, 216, 0, 48)).toEqual({ height: 216, scroll: true });
  });
  it("gives back what would push the hero past its bottom, and scrolls inside", () => {
    expect(fitHeight(200, 216, 80, 48)).toEqual({ height: 120, scroll: true });
  });
  it("never drops under two lines, or under the text itself when it is shorter", () => {
    expect(fitHeight(300, 216, 500, 48)).toEqual({ height: 48, scroll: true });
    expect(fitHeight(24, 216, 500, 48)).toEqual({ height: 24, scroll: false });
  });
});

describe("the composers", () => {
  it("sit in a hero that measures its room, in every tool", () => {
    for (const tool of TOOLS) expect(draw(tool)).toContain("data-grow-room");
  });

  it("switch to the tall layout, buttons on one row beneath the text, with a file attached or a long draft", () => {
    expect(draw("copilot", { attachment: ATTACHMENT })).toMatch(/class="cop-comp"[^>]*data-multi="1"/);
    expect(draw("copilot")).toMatch(/class="cop-comp"[^>]*data-multi="0"/);
    expect(draw("chatgpt", { attachment: ATTACHMENT })).toMatch(/class="gpt-comp"[^>]*data-multi="1"/);
    expect(draw("gemini", { draft: "line one\nline two" })).toMatch(/class="gem-comp"[^>]*data-tall="1"/);
  });
});
