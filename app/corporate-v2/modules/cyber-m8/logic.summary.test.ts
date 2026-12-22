import { describe, expect, it } from "vitest";
import { resolveTrack, type ReportsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_8 } from "@/app/cyber-awareness/manifests/module8";
import { dayLine, dayScore, detailsCheck, gapsOf, reportVerdict, type ReportDraft } from "./logic";

/* Module 8, UAT 2026-12-22, "That was your day": the tester took the best
 * route on the laptop, so You and Best read the same, yet it counted as a
 * gap with nothing to say why; and putting the laptop password in the
 * report still counted as reported "safely". */

const rp = resolveTrack(AWARENESS_MODULE_8, "general").block.practise as ReportsPractise;
const [link, mail, phone, laptop] = rp.incidents;
const best = (list: { grade: string }[]) => list.findIndex((o) => o.grade === "best");
const useful = (inc: typeof link) => inc.details.flatMap((x, i) => (x.useful ? [i] : []));
const perfect = (inc: typeof link): ReportDraft => ({ route: best(inc.route), details: useful(inc), checked: true, meanwhile: best(inc.meanwhile), sent: true });
const password = laptop.details.findIndex((x) => /password/i.test(x.text));

describe("Module 8 reports: a harmful detail makes the report wrong", () => {
  it("flags exactly the details that do harm to send", () => {
    const flagged = rp.incidents.flatMap((inc) => inc.details.filter((x) => x.harmful).map((x) => x.text));
    expect(flagged).toEqual([
      "The fake email, forwarded to the whole team as a warning",
      "A copy of the list, attached so {{firm.contact}} can see it",
      "My laptop password, so IT can sign in and check it",
    ]);
    for (const inc of rp.incidents) for (const x of inc.details) if (x.harmful) expect(x.useful, x.text).toBe(false);
  });

  it("marks the tester's laptop report wrong, not safe", () => {
    const d: ReportDraft = { ...perfect(laptop), details: [...useful(laptop), password] };
    expect(reportVerdict(laptop, d)).toBe("wrong");
    expect(detailsCheck(laptop, d).title).toBe("Not quite.");
  });

  it("still calls the perfect report right, and harmless noise a gap", () => {
    for (const inc of rp.incidents) expect(reportVerdict(inc, perfect(inc))).toBe("right");
    const fault = laptop.details.findIndex((x) => !x.useful && !x.harmful);
    expect(reportVerdict(laptop, { ...perfect(laptop), details: [...useful(laptop), fault] })).toBe("safe");
    expect(reportVerdict(link, { ...perfect(link), details: [...useful(link), 1] })).toBe("wrong");
  });
});

describe("Module 8 reports: the day's summary says what went wrong", () => {
  it("counts the password report as not quite right, never as safe", () => {
    const drafts = { 0: perfect(link), 1: perfect(mail), 2: perfect(phone), 3: { ...perfect(laptop), details: [...useful(laptop), password] } };
    const s = dayScore(rp, drafts);
    expect(s).toMatchObject({ right: 3, safe: 0, wrong: 1, total: 4 });
    expect(dayLine(s)).toBe("3 of 4 reported right, and 1 not quite right.");
    expect(dayLine(s)).not.toMatch(/safely/);
  });

  it("words every mix of results", () => {
    expect(dayLine({ right: 4, safe: 0, wrong: 0, total: 4 })).toBe("4 of 4 reported right.");
    expect(dayLine({ right: 3, safe: 1, wrong: 0, total: 4 })).toBe("3 of 4 reported right, and 1 safely but with a gap.");
    expect(dayLine({ right: 2, safe: 1, wrong: 1, total: 4 })).toBe("2 of 4 reported right, 1 safely but with a gap, and 1 not quite right.");
    expect(dayLine({ right: 0, safe: 0, wrong: 4, total: 4 })).toBe("0 of 4 reported right, and 4 not quite right.");
  });

  it("names the password as the thing that does not belong, when the route was the best", () => {
    const d: ReportDraft = { ...perfect(laptop), details: [...useful(laptop), password] };
    expect(gapsOf(laptop, d)).toEqual([{ k: "Does not belong", text: laptop.details[password].text }]);
  });

  it("names a missed detail, and a move that was not the best", () => {
    const d: ReportDraft = { ...perfect(laptop), details: useful(laptop).slice(1), meanwhile: laptop.meanwhile.findIndex((o) => o.grade === "ok") };
    const g = gapsOf(laptop, d);
    expect(g[0]).toEqual({ k: "Useful, missed", text: laptop.details[useful(laptop)[0]].text });
    expect(g[1].k).toBe("While you waited");
    expect(g[1].text).toMatch(/\. Best: Ring lost property/);
  });

  it("has nothing to add for a report that was right", () => {
    for (const inc of rp.incidents) expect(gapsOf(inc, perfect(inc))).toEqual([]);
  });
});
