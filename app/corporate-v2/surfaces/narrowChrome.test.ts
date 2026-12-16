import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* At phone width the Office title bars keep to the window (nothing cut at
 * the right edge), and Teams shows the Copilot pane alone rather than the
 * meeting's header printed over it. */
const css = (f: string) => readFileSync(`app/corporate-v2/surfaces/${f}`, "utf8").replace(/\r\n/g, "\n");
const blocks = (src: string, query: string) => {
  const out: string[] = [];
  for (let at = src.indexOf(query); at > -1; at = src.indexOf(query, at + 1)) {
    let depth = 0;
    for (let i = src.indexOf("{", at); i < src.length; i++) {
      if (src[i] === "{") depth++;
      if (src[i] === "}" && --depth === 0) {
        out.push(src.slice(at, i + 1));
        break;
      }
    }
  }
  return out.join("\n");
};

describe("Office title bars at phone width", () => {
  it("Excel: the window buttons, name and chevron go, and the Quick Access group gives way before the picture", () => {
    const b = blocks(css("excel/excel-x.css"), "@container xlx (max-width: 640px)");
    expect(b).toMatch(/\.w11\.xlx \.xlx-caps,\s*\.w11\.xlx \.xl-tb-name,\s*\.w11\.xlx \.xl-qat-chev \{\s*display: none;/);
    expect(b).toMatch(/\.w11\.xlx \.xl-tb-left \{\s*flex: 0 1 auto;\s*min-width: 0;\s*overflow: hidden;/);
    expect(b).toMatch(/\.w11\.xlx \.xl-tb-right \{\s*flex: none;/);
  });

  it("Word: the window buttons (the stray dash), name, spacer and chevrons go", () => {
    const b = blocks(css("word/word.css"), "@container wdx (max-width: 640px)");
    expect(b).toMatch(/\.wdx-caps,\s*\.wdx-tb-name,\s*\.wdx-tb-right,\s*\.wdx-qat-chev \{\s*display: none;/);
    expect(b).toMatch(/\.wdx-tb-left \{\s*flex: 0 1 auto;\s*min-width: 0;\s*overflow: hidden;/);
  });
});

describe("Teams recap with Copilot open at phone width", () => {
  it("shows the Copilot pane alone, full width", () => {
    const b = blocks(css("teamsrecap/recap.css"), "@container ibt (max-width: 700px)");
    expect(b).toMatch(/\.tmr\[data-copilot="true"\] \.tmr-meet \{\s*display: none;/);
    expect(b).toMatch(/\.tmr\[data-copilot="true"\] \.tmr-cp \{\s*flex: 1 1 auto;\s*width: auto;\s*min-width: 0;/);
  });
});
