import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BRIEF_EYEBROW } from "./logic";

/* The practice tabs on a phone, and the line above every check practice's
 * brief. The CSS is read as text: the rules that matter are which ones
 * apply at phone width. */

const here = join(process.cwd(), "app", "corporate-v2", "modules", "fluent-checkrun");
const css = (f: string) => readFileSync(join(here, f), "utf8").replace(/\r\n/g, "\n");
/* every declaration block for a selector, joined: later rules win in CSS */
const rule = (src: string, sel: string) =>
  [...src.matchAll(new RegExp(`(^|\\n)\\s*${sel.replace(/[.[\]"=]/g, (c) => `\\${c}`)} \\{([^}]*)\\}`, "g"))].map((m) => m[2]).join(" ");
/* every block inside "@media (max-width: 760px)" */
const phoneBlocks = (src: string) => [...src.matchAll(/@media \(max-width: 760px\) \{\n([\s\S]*?)\n\}/g)].map((m) => m[1]).join("\n");

describe("practice tabs on a phone", () => {
  const src = css("checkrun.css");
  const phone = phoneBlocks(src);
  /* the laptop rules: everything outside the media blocks */
  const laptop = src.replace(/@media [^{]*\{\n[\s\S]*?\n\}/g, "");

  it("keep the laptop strip as it was: one line that can scroll", () => {
    expect(rule(laptop, ".fck-tabs")).toContain("overflow-x: auto");
    expect(rule(laptop, ".fck-tabs")).not.toContain("flex-wrap");
    expect(rule(laptop, ".fck-tab")).toContain("flex: none");
  });

  it("wrap onto more lines at phone width, so no tab is hidden", () => {
    const tabs = rule(phone, ".fck-tabs");
    expect(tabs).toContain("flex-wrap: wrap");
    expect(tabs).toContain("overflow-x: visible");
  });

  it("let a long file name break inside its tab, never wider than the strip", () => {
    const tab = rule(phone, ".fck-tab");
    expect(tab).toContain("max-width: 100%");
    expect(tab).toContain("overflow-wrap: anywhere");
    expect(tab).toContain("white-space: normal");
    expect(tab).toMatch(/flex: 0 1 auto/);
  });

  it("keep the dot that marks the tab a check needs, with room for it", () => {
    expect(rule(src, `.fck-tab[data-target="1"]::after`)).toContain("position: absolute");
    expect(phone).not.toMatch(/data-target[^{]*\{[^}]*display: none/);
    /* the right padding is larger than the left, for the dot */
    const pad = rule(phone, ".fck-tab").match(/padding: (\d+)px (\d+)px (\d+)px (\d+)px/)!;
    expect(Number(pad[2])).toBeGreaterThan(Number(pad[4]));
  });

  it("wrap in the phone-sized practice too", () => {
    const p = css("phone.css");
    expect(rule(p, ".fph-tabs")).toContain("flex-wrap: wrap");
    expect(rule(p, ".fph-tabs")).not.toContain("overflow-x: auto");
    expect(rule(p, ".fph-tab")).toContain("max-width: 100%");
    expect(rule(p, `.fph-tab[data-target="1"]::after`)).toContain("position: absolute");
  });
});

describe("the line above a check practice's brief", () => {
  it("says what the screen is for, and claims nothing about the answer", () => {
    expect(BRIEF_EYEBROW).toBe("Practise · Before you start");
    for (const f of ["CheckRunPractice.tsx", "coach.tsx"]) {
      const src = css(f);
      expect(src, f).toContain("eyebrow: BRIEF_EYEBROW,");
      expect(src, f).not.toMatch(/it says it is finished/i);
    }
  });
});
