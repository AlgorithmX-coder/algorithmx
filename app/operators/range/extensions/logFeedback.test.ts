import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { logFeedback } from "./marking";

/* Stage 2: a wrong flag says which mistake it is and why, line by line,
 * without giving away the rule a slip broke. */

const log = EXTENSIONS[1].stages[1].parts[0];
if (log.kind !== "log") throw new Error("stage 2 is the log");
const at = (time: string) => log.lines.findIndex((l) => l.time === time);

describe("logFeedback", () => {
  it("a fine line flagged by mistake says it is fine, and why", () => {
    const i = at("18:26");
    const fb = logFeedback(log.lines, { [String(i)]: "Scope" });
    expect(fb[String(i)]).toEqual({ kind: "fine", text: log.lines[i].note });
  });

  it("a slip flagged with the wrong rule says right to flag, wrong rule, with a clue", () => {
    const i = at("18:40");
    const fb = logFeedback(log.lines, { [String(i)]: "Timebox" });
    expect(fb[String(i)]?.kind).toBe("rule");
    expect(fb[String(i)]?.text).toBe(log.lines[i].clue);
  });

  it("says nothing on a right flag, an unflagged line, or a flag with no rule picked yet", () => {
    const i = at("18:40");
    const j = at("18:52");
    const fb = logFeedback(log.lines, { [String(i)]: "Scope", [String(j)]: "" });
    expect(fb).toEqual({});
  });

  it("every slip has its own clue, and no clue names the rule it broke", () => {
    for (const ln of log.lines.filter((l) => l.rule)) {
      expect(ln.clue, ln.time).toBeTruthy();
      expect(ln.clue?.toLowerCase(), ln.time).not.toContain((ln.rule as string).toLowerCase());
    }
  });
});
