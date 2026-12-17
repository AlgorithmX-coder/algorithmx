import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { COPILOT_FULL_MAX, ONE_PANE_MAX_MAIN, paneInFront } from "./onePane";

/* Outlook as narrow as a phone shows one pane at a time (AI Fluent Module 5
 * at 390 and 360 squeezed the reply to about 40px and Draft with Copilot's
 * box to nothing). The rule is decided by width in the CSS, never by
 * module; these tests pin both halves. */
const css = (f: string) => readFileSync(`app/corporate-v2/surfaces/outlook/${f}`, "utf8").replace(/\r\n/g, "\n");
const block = (src: string, query: string) => {
  const at = src.indexOf(query);
  expect(at, query).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = src.indexOf("{", at); i < src.length; i++) {
    if (src[i] === "{") depth++;
    if (src[i] === "}" && --depth === 0) return src.slice(at, i + 1);
  }
  return "";
};

describe("the pane in front on a narrow Outlook", () => {
  it("is the reading pane while a message or a reply is open", () => {
    expect(paneInFront({ reading: true, toList: false })).toBe("read");
  });
  it("is the list after the back arrow, or with nothing open", () => {
    expect(paneInFront({ reading: true, toList: true })).toBe("list");
    expect(paneInFront({ reading: false, toList: false })).toBe("list");
    expect(paneInFront({ reading: false, toList: true })).toBe("list");
  });
});

describe("the narrow rule in the CSS", () => {
  const x = css("outlook-x.css");
  const c = css("outlook-copilot.css");

  it("measures the main area, so a Copilot pane beside it counts", () => {
    expect(x).toMatch(/\.olx \.ibo-main \{\s*container: olxmain \/ inline-size;/);
  });

  it("shows one pane at a time at or under the main-area width, the other hidden and the list full width", () => {
    const b = block(x, `@container olxmain (max-width: ${ONE_PANE_MAX_MAIN}px)`);
    expect(b).toMatch(/\.olx \.ibo-panes\[data-show="read"\] > \.ibo-list,\s*\.olx \.ibo-panes\[data-show="list"\] > \.ibo-read \{\s*display: none;/);
    expect(b).toMatch(/\.olx \.ibo-panes\[data-show\] > \.ibo-list \{\s*flex: 1 1 auto;/);
    expect(b).toMatch(/\.olx \.ibo-panes\[data-show="read"\] \.olx-back \{[^}]*display: flex;/);
  });

  it("keeps the back arrow hidden on a wide window", () => {
    const outside = x.replace(block(x, `@container olxmain (max-width: ${ONE_PANE_MAX_MAIN}px)`), "");
    expect(outside).toMatch(/\.olx-back \{\s*display: none;\s*\}/);
    expect(outside).not.toMatch(/\[data-show/);
  });

  it("gives Draft with Copilot's words a row of their own, the box the pane's width", () => {
    const b = block(c, `@container olxmain (max-width: ${ONE_PANE_MAX_MAIN}px)`);
    expect(b).toMatch(/\.olx \.olc-box \{\s*width: 100%;/);
    expect(b).toMatch(/\.olx \.olc-box-input \{\s*order: -1;\s*flex: 1 0 100%;/);
  });

  it("shows the Copilot pane alone on a window too narrow for mail beside it, its button always in reach", () => {
    const b = block(c, `@container ibo (max-width: ${COPILOT_FULL_MAX}px)`);
    expect(b).toMatch(/\.olx\[data-cp-pane="true"\] \.ibo-main \{\s*display: none;/);
    expect(b).toMatch(/\.olx\[data-cp-pane="true"\] \.olc-pane \{\s*flex: 1 1 auto;/);
    expect(b).toMatch(/\.olx \.ibo-ribbon > \.olc-rb \{\s*order: -1;/);
  });

  it("leaves the shared inbox Outlook's stylesheet alone", () => {
    const shared = readFileSync("app/corporate-v2/inbox/outlook.css", "utf8");
    expect(shared).not.toMatch(/olxmain|olx-back/);
    /* The inbox's own Outlook has its own one-pane rule there, kept off this surface. */
    const lines = shared.split(/\r?\n/).filter((l) => l.includes("[data-show"));
    for (const l of lines) expect(l).toMatch(/^\s*\.ibo:not\(\.olx\) /);
  });
});

describe("the surface", () => {
  const src = readFileSync("app/corporate-v2/surfaces/outlook/Outlook.tsx", "utf8");
  it("marks the pane in front on mail only, and has a back arrow to the folder", () => {
    expect(src).toContain('data-show={module === "mail" ? front : undefined}');
    expect(src).toContain("aria-label={`Back to ${folderName}`}");
    expect(src).toContain("onOpen={openFromList}");
  });
});
