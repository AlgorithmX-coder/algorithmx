import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

/* UAT 12-24 row 47 and its follow-up: in a short window the account menu
 * keeps to the room above the account row and scrolls inside, so its first
 * rows are never cut off by the rail. ChatGPT (PR #1744) and Claude. */
const read = (f: string) => readFileSync(`app/corporate-v2/tools/${f}`, "utf8");

describe("account menus fit a short window", () => {
  for (const [tool, tsx, css, menu, rail] of [
    ["ChatGPT", "ChatGPTExtras.tsx", "chatgpt-x.css", "gpt-am", "gpt-rail"],
    ["Claude", "ClaudeExtras.tsx", "claude-x.css", "cld-am", "cld-rail"],
  ] as const) {
    it(`${tool}: the menu scrolls inside`, () => {
      const rule = read(css).split("\n").find((l) => l.startsWith(`.${menu} {`));
      expect(rule).toContain("overflow-y: auto");
    });
    it(`${tool}: the menu's height is capped to the room above the account row`, () => {
      const src = read(tsx);
      expect(src).toContain(`el?.closest(".${rail}")`);
      expect(src).toMatch(/el\.style\.maxHeight = room > 0/);
    });
  }
});
