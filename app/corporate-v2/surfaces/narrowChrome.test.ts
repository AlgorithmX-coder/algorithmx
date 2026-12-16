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

  it("shows the meeting or the chat list, one at a time, with the back arrow only then", () => {
    const all = css("teamsrecap/recap.css");
    const b = blocks(all, "@container ibt (max-width: 700px)");
    expect(b).toMatch(/\.tmr\[data-show="meet"\] \.tmr-list,\s*\.tmr\[data-show="list"\] \.tmr-meet \{\s*display: none;/);
    expect(b).toMatch(/\.tmr\[data-show="list"\] \.tmr-list \{\s*flex: 1 1 auto;\s*width: auto;/);
    expect(b).toMatch(/\.tmr\[data-show="meet"\] \.tmr-back \{\s*display: grid;/);
    expect(all).toMatch(/^\.tmr-back \{\s*display: none;\s*\}/m);
  });

  it("gives the tabs their own row when the meeting is narrower than its header, and keeps Join and Copilot", () => {
    const all = css("teamsrecap/recap.css");
    expect(all).toMatch(/\.tmr-meet \{[^}]*container: tmrmeet \/ inline-size;/);
    const b = blocks(all, "@container tmrmeet (max-width: 600px)");
    expect(b).toMatch(/\.tmr-head \{\s*height: auto;\s*flex-wrap: wrap;/);
    expect(b).toMatch(/\.tmr-tabs \{\s*order: 1;\s*flex: 1 0 100%;/);
    const tight = blocks(all, "@container tmrmeet (max-width: 460px)");
    expect(tight).toMatch(/\.tmr-extra,\s*\.tmr-vsep \{\s*display: none;/);
    expect(tight).not.toMatch(/tmr-join[^{]*\{\s*display: none/);
  });
});
