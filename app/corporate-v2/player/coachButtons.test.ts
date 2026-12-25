import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/* UAT 12-24 row 21: the coach strip is a flex column that scrolls, so a
 * button inside it shrank to a thin strip whenever the coach ran long
 * (Module 4 Practise "This is the line", the failed result's "Read the
 * Learn screens again"). Each keeps its full height. */

const css = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("buttons in the coach are never squashed", () => {
  it.each([
    ["This is the line (Module 4 Practise)", "app/corporate-v2/modules/cleared-m4/cc4.css", ".cc4-btn"],
    ["Read the Learn screens again (a failed result)", "app/corporate-v2/player/player.css", ".cvp-again"],
  ])("%s", (_, file, sel) => {
    const rule = css(file).split(/\r?\n/).find((l) => l.startsWith(`${sel} {`));
    expect(rule).toBeDefined();
    expect(rule).toMatch(/flex-shrink:\s*0/);
  });
});
