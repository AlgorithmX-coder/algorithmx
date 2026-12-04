import { describe, expect, it } from "vitest";
import { MODULES } from "./index";
import { PARTS } from "../../syllabus";

/* Each rebuilt module names its Part exactly as the syllabus and the course
 * home do: "Part 3: Documents and files". */
describe("rebuilt modules name their Part as the syllabus does", () => {
  for (const [id, m] of Object.entries(MODULES)) {
    it(id, () => {
      const part = PARTS.find((p) => p.modules.some((x) => x.id === id))!;
      expect(m.partLabel).toBe(`${part.label}: ${part.title}`);
    });
  }
});
