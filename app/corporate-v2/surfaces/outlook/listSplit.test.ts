import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { LIST_MIN, READ_MIN, clampList } from "./listSplit";

/* The drag handle between Outlook's list and reading pane (UAT 12-20). */
describe("the list's dragged width", () => {
  it("never goes under LIST_MIN", () => {
    expect(clampList(40, 900)).toBe(LIST_MIN);
  });
  it("never leaves the reading pane under READ_MIN", () => {
    expect(clampList(800, 900)).toBe(900 - READ_MIN);
  });
  it("is the dragged width in between", () => {
    expect(clampList(260.4, 900)).toBe(260);
  });
  it("stays at LIST_MIN when there is no room at all", () => {
    expect(clampList(300, 200)).toBe(LIST_MIN);
  });
});

describe("the CSS", () => {
  const x = readFileSync("app/corporate-v2/surfaces/outlook/outlook-x.css", "utf8").replace(/\r\n/g, "\n");
  it("hides the handle when Outlook shows one pane at a time", () => {
    const at = x.indexOf("@container olxmain (max-width: 540px)");
    expect(x.slice(at, at + 900)).toMatch(/\.olx \.olx-split \{\s*display: none;/);
  });
  it("keeps the handle's class off the Message ribbon's Paste button (UAT 12-22)", () => {
    const tsx = readFileSync("app/corporate-v2/surfaces/outlook/Outlook.tsx", "utf8");
    const paste = tsx.match(/<span className="([^"]*)" data-k="paste"/);
    expect(paste?.[1].split(" ")).toContain("olx-paste");
    expect(paste?.[1].split(" ")).not.toContain("olx-split");
    expect(x).toMatch(/\.olx-paste \{\s*gap: 2px;/);
  });
  it("stacks the message header on a thin reading pane", () => {
    expect(x).toMatch(/\.olx \.ibo-read \{\s*container: olxread \/ inline-size;/);
    expect(x).toMatch(/@container olxread \(max-width: 440px\)/);
  });
});
