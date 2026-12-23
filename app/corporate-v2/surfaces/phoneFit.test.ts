import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* AI Cleared on a phone-width window: Word showed the CV as an A4 page
 * shrunk to about 5px text, the PDF page ran past the viewer's right edge,
 * the tools' Settings squeezed each row to a word a line and the account
 * menu was squeezed into the closed rail; with four tabs open, a tab
 * collapsed under its neighbour. These tests pin the rules. */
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

  /* Cyber Awareness Module 6: Edge beside the phone is about 600px wide, so
   * a fixed 640px page ran past its right edge and the letterhead was cut
   * off. The page now fits the window, text and all, and the toolbar keeps
   * every button on one row. */
  it("fits the page to a window narrower than the page, scaling its text with it", () => {
    const css = src("app/corporate-v2/surfaces/web/pdf.css");
    const sheet = css.match(/\n\.pdx-sheet \{[^}]*\}/)?.[0] ?? "";
    expect(sheet).toContain("--pdx-w: calc(var(--pdx-z) * min(640px, 100cqw - 44px));");
    expect(sheet).toContain("width: var(--pdx-w);");
    expect(sheet).toContain("font-size: calc(var(--pdx-w) * 11.5 / 640);");
    expect(sheet).toContain("min-height: calc(var(--pdx-w) * 905 / 640);");
    expect(css).toMatch(/\.pdx-sheet\.serif \{[^}]*font-size: calc\(var\(--pdx-w\) \* 12\.5 \/ 640\);/);
    expect(css).toMatch(/\.pdx \{ position: relative; container-type: inline-size; \}/);
  });

  it("keeps the toolbar on one row in a window a little wider than a phone", () => {
    const css = src("app/corporate-v2/surfaces/web/pdf.css");
    const at = css.indexOf("@container (min-width: 561px) and (max-width: 669px)");
    expect(at).toBeGreaterThan(-1);
    const mid = css.slice(at, css.indexOf("}\n}", at) + 3);
    expect(mid).toContain(".pdx .pdfv-tool { gap: 0; font-size: 0; }");
    expect(mid).toContain(".pdx .pdfv-page { white-space: nowrap; }");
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

describe("Edge's tab strip with several tabs on a phone", () => {
  it("keeps every tab at least icon-wide, its overflow clipped inside it", () => {
    const css = src("app/corporate-v2/shell/v2.css");
    expect(css).toMatch(/\.cv2-bf-tab \{[^}]*min-width: 36px; overflow: hidden;/);
  });
});

describe("ChatGPT's top bar on a phone", () => {
  it("shows Share as its icon and keeps the model menu inside the chat column", () => {
    const css = src("app/corporate-v2/tools/chatgpt-x.css");
    expect(css).toContain(".gpt[data-narrow] .gpt-share { gap: 0; padding: 0 9px !important; font-size: 0 !important; }");
    expect(css).toContain(".gpt[data-narrow] .gpt-menu { width: 248px; }");
  });
});

describe("Gemini's account card on a phone", () => {
  it("spans the chat column instead of running off its left edge", () => {
    const css = src("app/corporate-v2/tools/gemini-x.css");
    expect(css).toContain(".gem[data-narrow] .gem-ac { left: 8px; right: 8px; width: auto; }");
  });
});

describe("Gemini's model menu and Settings & help on a phone", () => {
  it("hangs the model menu from the message box, at its width", () => {
    const css = src("app/corporate-v2/tools/gemini-x.css");
    expect(css).toContain(".gem[data-narrow] .gem-right .gem-pick { position: static; }");
    expect(css).toContain(".gem[data-narrow] .gem-right .gem-menu { left: 0; right: 0; bottom: 54px; width: auto; }");
    expect(src("app/corporate-v2/tools/gemini.css")).toMatch(/\.gem-comp \{ position: relative;/);
    expect(css).toContain(".gem[data-narrow] .gem-main > :has(.gem-right .gem-menu) { z-index: 3; }");
  });
  it("lets Settings & help open over the chat when the rail is closed", () => {
    expect(src("app/corporate-v2/tools/gemini-x.css")).toContain('.gem[data-rail="closed"] .gem-rail:has(.gem-sm) { overflow: visible; }');
  });
});

describe("two class tiles on a phone", () => {
  it("stack in a row under 392px and stay two equal columns above it", () => {
    const css = src("app/corporate-v2/player/player.css");
    expect(css).toContain('.cvp-tiles[data-count="2"] { grid-template-columns: repeat(auto-fit, minmax(min(100%, 190px), 1fr)); }');
  });
});

describe("the Teams recap bar on a phone", () => {
  it("keeps Copilot's icon inside the meeting and lets the date give way", () => {
    const css = src("app/corporate-v2/surfaces/teamsrecap/recap.css");
    const at = css.indexOf("/* The bar under the tabs on a phone");
    expect(at).toBeGreaterThan(-1);
    const b = css.slice(at, css.indexOf(".tmr-cp-head {", at));
    expect(b).toMatch(/\.tmr-date \{\s*min-width: 0;\s*overflow: hidden;/);
    expect(b).toMatch(/\.tmr-bar button\.tmr-barbtn \{\s*flex: none;\s*gap: 0;\s*padding: 0 7px;\s*font-size: 0;/);
  });
});
