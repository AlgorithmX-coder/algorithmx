import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EXTENSION_MODULES, extensionFor } from "./index";
import { logLineState } from "./marking";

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

/* A flagged line used to go red as soon as it was flagged, right or wrong. */
describe("the colours of a line-by-line part", () => {
  const logs = EXTENSION_MODULES.flatMap((n) => extensionFor(n)!.stages.flatMap((s) => s.parts).flatMap((p) => (p.kind === "log" ? [{ n, p }] : [])));

  it("never mark a flagged line right or wrong before the check, in any extension", () => {
    expect(logs.length).toBeGreaterThan(0);
    for (const { n, p } of logs) for (const ln of p.lines) for (const flag of ["", ...p.rules]) expect(logLineState(ln, flag, false, false), `${n} ${ln.time}`).toBe("picked");
  });
  it("mark each flag by what it is once checked", () => {
    for (const { n, p } of logs) {
      const fine = p.lines.find((l) => !l.rule)!;
      const slip = p.lines.find((l) => l.rule)!;
      const other = p.rules.find((r) => r !== slip.rule && r !== slip.also)!;
      const at = `module ${n}`;
      expect(logLineState(fine, p.rules[0], true, false), at).toBe("wrong");
      expect(logLineState(slip, slip.rule, true, false), at).toBe("right");
      expect(logLineState(slip, other, true, false), at).toBe("wrongRule");
      expect(logLineState(slip, "", true, false), at).toBe("picked");
      expect(logLineState(slip, undefined, true, false), at).toBeUndefined();
    }
  });
  it("show a picked line, and its rule, as neither right nor wrong", () => {
    for (const r of [rule('.oxt-ln[data-flag="picked"]'), rule('.oxt-ln[data-flag="picked"] .fl'), rule(".oxt-rules button[data-on]"), rule(".oxt-counter .c b")]) {
      expect(r).toContain("--indigo");
      expect(r).not.toMatch(/--(green|red|amber)|242, 109, 114|85, 217, 140/);
    }
  });
  it("turn green on a right flag and red on a wrong one, with a tick or a cross", () => {
    expect(rule('.oxt-ln[data-flag="right"] .fl, .oxt-ln[data-flag="wrongRule"] .fl')).toContain("--green");
    expect(rule('.oxt-ln[data-flag="wrong"] .fl')).toContain("--red");
    expect(rule('.oxt-ln[data-flag="wrong"], .oxt-ln[data-flag="wrongRule"]')).toContain("--red");
    expect(surfaces).toContain('"✕ flagged"');
    expect(surfaces).toContain('"✓ flagged"');
  });
});
