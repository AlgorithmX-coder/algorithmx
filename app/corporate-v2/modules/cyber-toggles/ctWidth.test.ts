import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* Cyber Awareness Modules 7 and 8 on a phone: the switch rows had a 180px
 * label column and no narrow rule, so at 360 the explanation was a sliver
 * one word wide. The narrow rule sits in a container query on the list's
 * own width, so a computer-width card keeps its three columns. */
const css = readFileSync("app/corporate-v2/modules/cyber-toggles/ct.css", "utf8").replace(/\r\n/g, "\n");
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

describe("the switch list on a narrow card", () => {
  const narrow = block(css, "@container ct-flips (max-width: 560px)");
  it("measures the list itself", () => {
    expect(css).toMatch(/\.ct-flips \{[^}]*container: ct-flips \/ inline-size;/);
  });
  it("puts the explanation under the label, beside the switch", () => {
    expect(narrow).toMatch(/\.ct-flip \{[^}]*grid-template-columns: auto minmax\(0, 1fr\);/);
    expect(narrow).toMatch(/\.ct-flip-says \{[^}]*grid-column: 2;/);
  });
  it("keeps three columns on a wide card", () => {
    expect(css.replace(narrow, "")).toMatch(/\.ct-flip \{[^}]*grid-template-columns: auto minmax\(180px, 0\.8fr\) minmax\(0, 1\.6fr\);/);
  });
});
