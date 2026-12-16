import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* AI Cleared on a phone-width window: Word showed the CV as an A4 page
 * shrunk to about 5px text, the PDF page ran past the viewer's right edge,
 * the tools' Settings squeezed each row to a word a line and the account
 * menu was squeezed into the closed rail. These tests pin the rules. */
const src = (f: string) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");

describe("Word on a phone", () => {
  it("reflows the text at full size (Mobile View) instead of zooming the page out", () => {
    const word = src("app/corporate-v2/surfaces/word/Word.tsx");
    expect(word).toContain("const reflow = reflows(canvasW, p.zoom);");
    expect(word).toContain("data-reflow={reflow || undefined}");
    const doc = src("app/corporate-v2/surfaces/word/Document.tsx");
    expect(doc).toContain("style={p.reflow ? undefined : { zoom }}");
    const css = src("app/corporate-v2/surfaces/word/word.css");
    expect(css).toMatch(/\.wdx\[data-reflow\] \.wdx-page \{\s*width: auto;\s*height: auto;/);
    expect(css).toMatch(/\.wdx\[data-reflow\] \.wdx-pages \{\s*width: auto;/);
  });
});

describe("the PDF viewer on a phone", () => {
  it("reflows the page to the viewer's width", () => {
    const css = src("app/corporate-v2/surfaces/web/pdf.css");
    const at = css.lastIndexOf("@container (max-width: 560px)");
    const narrow = css.slice(at);
    expect(narrow).toMatch(/\.pdx-doc \{ width: auto;/);
    expect(narrow).toMatch(/\.pdx-sheet \{ width: auto; min-width: 0;/);
  });
});

describe("the AI tools' Settings and account menu on a phone", () => {
  const tools = [
    ["copilot-x.css", ".cop[data-narrow] .cop-set-grid { grid-template-columns: minmax(0, 1fr);", ".cop[data-rail=\"closed\"] .cop-am { right: auto;"],
    ["chatgpt-x.css", ".gpt[data-narrow] .gpt-set { height: 100%; grid-template-columns: minmax(0, 1fr);", ".gpt[data-rail=\"closed\"] .gpt-am { right: auto;"],
    ["claude-x.css", ".cld[data-narrow] .cld-setp-grid { grid-template-columns: minmax(0, 1fr);", ".cld[data-rail=\"closed\"] .cld-am { right: auto;"],
  ] as const;
  for (const [file, settings, menu] of tools) {
    it(`${file}: Settings in one column and the account menu at full width`, () => {
      const css = src(`app/corporate-v2/tools/${file}`);
      expect(css).toContain(settings);
      expect(css).toContain(menu);
    });
  }
});
