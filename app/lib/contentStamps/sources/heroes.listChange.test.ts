import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/* A Cyber Heroes week's stamp covers that week's content only: a week file
 * pulls in nothing shared but its own entry of WEEK_INTROS, so adding a
 * week, or editing another week's intro, never moves this week's hash. */

const DIR = path.join(process.cwd(), "app", "lesson", "weekContent");

describe("Heroes stamps cover one week each", () => {
  for (let w = 1; w <= 20; w++) {
    it(`week ${w} takes only its own intro from the shared data`, () => {
      const src = fs.readFileSync(path.join(DIR, `week${w}.ts`), "utf8");
      const imports = [...src.matchAll(/^import\s+(type\s+)?\{[^}]*\}\s+from\s+"([^"]+)";/gm)].filter((m) => !m[1]).map((m) => m[2]);
      expect(imports).toEqual(["./weekIntros"]);
      // every index into it is this week's own number
      const indexed = [...src.matchAll(/WEEK_INTROS\[([^\]]*)\]/g)].map((m) => m[1].trim());
      expect(indexed.length).toBeGreaterThan(0);
      expect(indexed.every((i) => i === String(w))).toBe(true);
      // and it is never spread or passed whole
      expect(/WEEK_INTROS(?!\[)\s*[,)}.]/.test(src.replace(/^import.*$/gm, ""))).toBe(false);
    });
  }
});
