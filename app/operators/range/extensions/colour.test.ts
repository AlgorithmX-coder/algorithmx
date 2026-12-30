import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/* UAT sheet 14: in every sort, the first bucket went green and the second red
 * the moment it was picked, right or wrong. Colour now comes only from the
 * check: green is right, red is wrong, and a pick on its own is neither. */

const css = readFileSync(join(__dirname, "extension.css"), "utf8");
const surfaces = readFileSync(join(__dirname, "surfaces.tsx"), "utf8");
const rule = (selector: string) => css.split("\n").find((l) => l.startsWith(`${selector} {`)) ?? "";

describe("the colours of a sort", () => {
  it("never depend on which bucket was picked", () => {
    expect(css).not.toMatch(/data-b=/);
    expect(surfaces).not.toMatch(/data-b=/);
  });
  it("show a pick as neither right nor wrong until it is checked", () => {
    const picked = rule(".oxt-tog[data-on]");
    expect(picked).toContain("--indigo");
    expect(picked).not.toMatch(/--(green|red|amber)/);
  });
  it("turn green on a right row and red on a wrong one", () => {
    expect(rule('.oxt-bk-row[data-mark="right"] .oxt-tog[data-on]')).toContain("--green");
    expect(rule('.oxt-bk-row[data-mark="wrong"] .oxt-tog[data-on]')).toContain("--red");
  });
});
