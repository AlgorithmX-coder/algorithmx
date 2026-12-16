import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* Outlook on a phone-width window (Cyber Awareness Modules 1 and 2): the
 * inbox's own Outlook kept the list beside a reading pane squeezed to a
 * sliver, Report ran off the ribbon, the contact card ran off the window
 * and the search box covered the app name. These tests pin the rules. */
const src = (f: string) => readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const block = (s: string, query: string) => {
  const at = s.indexOf(query);
  expect(at, query).toBeGreaterThan(-1);
  let depth = 0;
  for (let i = s.indexOf("{", at); i < s.length; i++) {
    if (s[i] === "{") depth++;
    if (s[i] === "}" && --depth === 0) return s.slice(at, i + 1);
  }
  return "";
};
const css = src("app/corporate-v2/inbox/outlook.css");

describe("the inbox's Outlook on a phone", () => {
  it("shows the list or the open message, never both squeezed", () => {
    const narrow = block(css, "@container ibo (max-width: 600px) {\n  .ibo:not(.olx)");
    expect(narrow).toContain('.ibo-panes[data-show="read"] > .ibo-list');
    expect(narrow).toContain('.ibo-panes[data-show="list"] > .ibo-read');
    expect(narrow).toContain('.ibo-panes[data-show="read"] .ibo-back');
    expect(block(css.replace(narrow, ""), ".ibo-back {")).toContain("display: none");
  });
  it("is wired into the component, with a back arrow to the folder", () => {
    const s = src("app/corporate-v2/inbox/Outlook.tsx");
    expect(s).toContain('data-show={open ? "read" : "list"}');
    expect(s).toMatch(/className="ibo-back"[\s\S]{0,200}onClick=\{\(\) => setView\(\{ open: null \}\)\}/);
  });
});

describe("the Home ribbon on a phone", () => {
  it("keeps Report on screen by dropping the buttons that only show what is coming", () => {
    const narrow = block(css, "@container ibo (max-width: 480px)");
    expect(narrow).toContain('.ibo-ribbon:has([data-k="report"]) > .ibo-rb:not([data-k="report"])');
    expect(narrow).toMatch(/\.ibo-search \{[^}]*position: static/);
  });
});

describe("the contact card on a phone", () => {
  it("spans the message's card so the address is not cut off", () => {
    const narrow = block(css, "@container ibo (max-width: 600px) {\n  .ibo-card {");
    expect(narrow).toMatch(/\.ibo-pcard \{[^}]*right: 8px[^}]*width: auto/);
    expect(narrow).toMatch(/\.ibo-card-from,\n\s+\.ibo-card-to \{[^}]*z-index: 1/);
    /* the message's buttons get their own row, so a long name never covers them */
    expect(narrow).toMatch(/\.ibo-card-side \{[^}]*flex: 1 0 100%/);
  });
});
