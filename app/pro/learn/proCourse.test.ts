import { describe, expect, it } from "vitest";
import { PRO_MODULE_COUNT, PRO_TOPIC_IDS, PRO_TOPIC_MINUTES, isProCourseFinished, moduleTopicIds } from "./proCourse";
import module01 from "../lessons/module01";
import module02 from "../lessons/module02";
import week01 from "../lessons/week01";
import module04 from "../lessons/module04";
import module05 from "../lessons/module05";
import module06 from "../lessons/module06";
import module07 from "../lessons/module07";
import module08 from "../lessons/module08";
import module09 from "../lessons/module09";
import module10 from "../lessons/module10";
import module11 from "../lessons/module11";
import module12 from "../lessons/module12";
import module13 from "../lessons/module13";
import module14 from "../lessons/module14";
import module15 from "../lessons/module15";
import module16 from "../lessons/module16";
import module17 from "../lessons/module17";
import module19 from "../lessons/module19";
import module20 from "../lessons/module20";
import module21 from "../lessons/module21";
import module22 from "../lessons/module22";

/* What "finished Cyber Pro" means, checked against the lessons themselves:
 * the certificate and the course hub count exactly the topics the modules
 * have, and the course length printed is the lessons' own minutes. */

const BY_N: Record<number, { topics: { id: string; minutes: number }[] }> = {
  1: module01, 2: module02, 3: week01, 4: module04, 5: module05, 6: module06, 7: module07, 8: module08, 9: module09, 10: module10,
  11: module11, 12: module12, 13: module13, 14: module14, 15: module15, 16: module16, 17: module17, 19: module19, 20: module20,
  21: module21, 22: module22,
};

describe("Cyber Pro completion", () => {
  it("lists every topic of every module, and the Code Lab", () => {
    for (let n = 1; n <= PRO_MODULE_COUNT; n++) {
      if (n === 18) {
        expect(moduleTopicIds(18)).toEqual(["m18t1"]);
        continue;
      }
      expect(moduleTopicIds(n), `module ${n}`).toEqual(BY_N[n].topics.map((t) => t.id));
    }
    expect(PRO_TOPIC_IDS).toHaveLength(106);
    expect(new Set(PRO_TOPIC_IDS).size).toBe(PRO_TOPIC_IDS.length);
  });

  it("states the course length the lessons add up to", () => {
    const sum = Object.values(BY_N).reduce((s, w) => s + w.topics.reduce((a, t) => a + t.minutes, 0), 0);
    expect(PRO_TOPIC_MINUTES).toBe(sum);
  });

  it("is finished only with every id", () => {
    expect(isProCourseFinished(PRO_TOPIC_IDS)).toBe(true);
    expect(isProCourseFinished(PRO_TOPIC_IDS.slice(1))).toBe(false);
    expect(isProCourseFinished([...PRO_TOPIC_IDS.filter((id) => id !== "m18t1"), "junk"])).toBe(false);
  });
});
