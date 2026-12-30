import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { markPickAll, pickAllMessage } from "./marking";

/* The Module 1 extension's story holds together (UAT 12-28): what stage 1
 * sorts all comes from Dan's email, the window he offers is the one the hint
 * and the log use, the rules the log is audited against were all written in
 * stage 1, and no feedback contradicts another. */

const ext = EXTENSIONS[1];
const email = ext.source?.body ?? "";
const stage1 = ext.stages[0].parts;
const part = <K extends string>(kind: K, id: string) => {
  const p = stage1.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<(typeof stage1)[number], { kind: K }>;
};

describe("pick-all feedback counts the wrong picks", () => {
  it("says one, two or more, and never one when there are two", () => {
    expect(pickAllMessage({ wrongPicks: [3], missing: 0 })).toMatch(/^One of your picks does not belong/);
    expect(pickAllMessage({ wrongPicks: [3, 4], missing: 0 })).toMatch(/^Two of your picks do not belong/);
    expect(pickAllMessage({ wrongPicks: [1, 3, 4], missing: 2 })).toMatch(/^Three of your picks do not belong/);
    expect(pickAllMessage({ wrongPicks: [], missing: 1 })).toMatch(/missing/);
  });
  it("on the ground rules, ticking both wrong answers gives the two-pick message", () => {
    const rules = part("pickAll", "rules");
    const wrong = rules.options.flatMap((o, i) => (o.correct ? [] : [i]));
    expect(wrong).toHaveLength(2);
    expect(pickAllMessage(markPickAll(rules.options, wrong))).toMatch(/^Two of your picks/);
    expect(rules.hints[0]).toMatch(/Two options do not belong/);
    expect(rules.hints[0]).not.toMatch(/One option/);
  });
});

describe("everything sorted in stage 1 comes from Dan's email", () => {
  const sort = part("buckets", "sort");
  it("has eight items, as the prompt says", () => {
    expect(sort.prompt).toMatch(/^Eight things came up in Dan's email/);
    expect(sort.items).toHaveLength(8);
  });
  it("names each one in the email", () => {
    const clues: Record<string, RegExp> = {
      "book.harbourline.range": /book\.harbourline\.range/,
      "staging.harbourline.range": /staging\.harbourline\.range/,
      "Test accounts": /test accounts/i,
      "pay.tillstone.range": /pay\.tillstone\.range/,
      "Real members' accounts": /real members/i,
      "Anything you find": /anything you find/i,
      "public Wi-Fi": /public Wi-Fi/,
      phishing: /phishing/i,
    };
    for (const it of sort.items) {
      const key = Object.keys(clues).find((k) => it.label.includes(k) || it.label.toLowerCase().includes(k.toLowerCase()));
      expect(key, it.label).toBeTruthy();
      expect(email, it.label).toMatch(clues[key as string]);
    }
  });
});

describe("the time window is the one Dan offered", () => {
  const win = part("pick", "window");
  it("Dan gives a start and an end, and the right answer and hints use them", () => {
    expect(email).toMatch(/6pm/);
    expect(email).toMatch(/10pm/);
    expect(win.options.find((o) => o.correct)?.text).toMatch(/18:00 to 22:00/);
    expect(win.hints[1]).toMatch(/Dan's email gives the hours/);
  });
  it("the log and the late sign-in still match that window", () => {
    const log = ext.stages[1].parts[0];
    if (log.kind !== "log") throw new Error("stage 2 is the log");
    expect(log.window).toMatch(/18:00 to 22:00/);
    const late = log.lines.find((l) => l.time === "22:30");
    expect(late?.rule).toBe("Timebox");
    expect(late?.note).toMatch(/22:00/);
  });
});

describe("the log is audited against rules written in stage 1", () => {
  const rules = part("pickAll", "rules");
  const right = rules.options.filter((o) => o.correct).map((o) => o.text).join(" | ");
  it("stage 1 has the team sign up to proving it small and keeping findings confidential", () => {
    expect(right).toMatch(/smallest amount of data/);
    expect(right).toMatch(/case file/);
    expect(right).toMatch(/slows, stop and ring the duty line/);
  });
  it("the log hint no longer claims rules stage 1 never wrote", () => {
    const log = ext.stages[1].parts[0];
    expect(log.hints[0]).not.toMatch(/five rules you wrote/);
    expect(log.hints[0]).toMatch(/stage 1/);
  });
});

describe("no feedback contradicts another", () => {
  it("reflection 4 does not say night two proves the flaw properly", () => {
    const q4 = ext.reflection[3];
    for (const o of q4.options) expect(o.reason).not.toMatch(/proves it properly/);
  });
});
