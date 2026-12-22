import { describe, expect, it } from "vitest";
import { resolveTrack, type ReportsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_8 } from "@/app/cyber-awareness/manifests/module8";
import {
  addressOf,
  callRoute,
  channelFor,
  channelOfRoute,
  chipState,
  clockOf,
  dayLine,
  dayScore,
  detailsCheck,
  firmDomain,
  headline,
  linesOf,
  reportTime,
  reportVerdict,
  ringBackRoute,
  stageOf,
  type ReportDraft,
} from "./logic";

const rp = resolveTrack(AWARENESS_MODULE_8, "general").block.practise as ReportsPractise;
const [link, mail, phone, laptop] = rp.incidents;
const best = (list: { grade: string }[]) => list.findIndex((o) => o.grade === "best");
const useful = (inc: typeof link) => inc.details.flatMap((x, i) => (x.useful ? [i] : []));
const perfect = (inc: typeof link): ReportDraft => ({ route: best(inc.route), details: useful(inc), checked: true, meanwhile: best(inc.meanwhile), sent: true });

describe("Module 8 reports: marking (the live player's)", () => {
  it("has the four incidents in the day's order", () => {
    expect(rp.incidents.map((x) => x.art)).toEqual(["link", "mail", "phone", "laptop"]);
  });

  it("calls a report right only with the best route, the best move and exactly the useful details", () => {
    for (const inc of rp.incidents) {
      expect(reportVerdict(inc, perfect(inc))).toBe("right");
      const extra = inc.details.findIndex((x) => !x.useful && !x.harmful);
      expect(reportVerdict(inc, { ...perfect(inc), details: [...useful(inc), extra] })).toBe("safe");
      const ok = inc.route.findIndex((o) => o.grade === "ok");
      expect(reportVerdict(inc, { ...perfect(inc), route: ok })).toBe("safe");
      const wrong = inc.meanwhile.findIndex((o) => o.grade === "wrong");
      expect(reportVerdict(inc, { ...perfect(inc), meanwhile: wrong })).toBe("wrong");
      expect(reportVerdict(inc, { details: [] })).toBe("wrong");
    }
  });

  it("words the step headlines and the details check as the live player does", () => {
    const b = link.route[best(link.route)];
    expect(headline(b, link.route)).toBe("Correct.");
    expect(headline(link.route[2], link.route)).toBe("Not quite. Best: Ring {{firm.contact}} now.");
    expect(headline(link.route[1], link.route)).toBe("Safe, but not the strongest move. Best: Ring {{firm.contact}} now.");
    expect(detailsCheck(link, { details: useful(link) })).toEqual({ tone: "best", title: "Correct.", body: "You included 4 of the 4 useful details, and none of the noise." });
    expect(detailsCheck(link, { details: [0, 1] }).body).toBe("You included 1 of the 4 useful details, and one that does not belong.");
    expect(detailsCheck(link, { details: [0, 1, 4] }).body).toBe("You included 1 of the 4 useful details, and 2 that do not belong.");
    expect(detailsCheck(link, { details: [0] }).tone).toBe("ok");
    expect(chipState(link, { details: [1] }, 1)).toBe("wrong");
    expect(chipState(link, { details: [1] }, 0)).toBe("missed");
    expect(chipState(link, { details: [1] }, 4)).toBe("left");
  });

  it("scores the day", () => {
    const drafts = { 0: perfect(link), 1: { ...perfect(mail), details: [0] }, 2: perfect(phone) };
    const s = dayScore(rp, drafts);
    expect(s.sent).toBe(3);
    expect(s.right).toBe(2);
    expect(s.safe).toBe(1);
    expect(dayLine(s)).toBe("2 of 4 reported right, and 1 safely but with a gap.");
    expect(dayLine({ right: 4, safe: 0, total: 4 })).toBe("4 of 4 reported right.");
  });
});

describe("Module 8 reports: the real channel", () => {
  it("takes the best route's channel from the model report", () => {
    expect(channelOfRoute(link, best(link.route))).toBe("call");
    expect(channelOfRoute(mail, best(mail.route))).toBe("call");
    expect(channelOfRoute(phone, best(phone.route))).toBe("teams");
    expect(channelOfRoute(laptop, best(laptop.route))).toBe("call");
  });

  it("gives the safe email route its own channel, and every other route the best way", () => {
    expect(channelOfRoute(link, 1)).toBe("email");
    expect(channelFor(link, { route: 1, details: [] })).toBe("email");
    expect(channelOfRoute(link, 2)).toBeNull();
    expect(channelFor(link, { route: 2, details: [] })).toBe("call");
    expect(channelFor(phone, { route: 2, details: [] })).toBe("teams");
    expect(channelFor(laptop, { route: 2, details: [] })).toBe("call");
    expect(channelFor(link, { details: [] })).toBeNull();
  });

  it("maps ringing from the iPhone onto the manifest's routes", () => {
    expect(link.route[callRoute(link)].grade).toBe("best");
    expect(phone.route[callRoute(phone)].grade).toBe("best");
    expect(phone.route[ringBackRoute(phone)].grade).toBe("wrong");
    expect(ringBackRoute(link)).toBe(-1);
  });

  it("walks the three steps, with a call to place first on the phone", () => {
    expect(stageOf({ details: [] }, null)).toBe("route");
    expect(stageOf({ route: 0, details: [] }, "call")).toBe("dial");
    expect(stageOf({ route: 0, details: [], placed: true }, "call")).toBe("details");
    expect(stageOf({ route: 0, details: [] }, "teams")).toBe("details");
    expect(stageOf({ route: 0, details: [1], checked: true }, "email")).toBe("meanwhile");
    expect(stageOf({ route: 0, details: [1], checked: true, meanwhile: 2 }, "email")).toBe("send");
    expect(stageOf({ route: 0, details: [1], checked: true, meanwhile: 2, sent: true }, "email")).toBe("sent");
  });

  it("writes the lines in manifest order into a message, and in the order said on a call", () => {
    const d: ReportDraft = { route: 0, details: [3, 0] };
    expect(linesOf(link, d, "email")).toEqual([link.details[0].text, link.details[3].text]);
    expect(linesOf(link, d, "call")).toEqual([link.details[3].text, link.details[0].text]);
  });

  it("puts the clock at the minute the report is made", () => {
    expect(rp.incidents.map(reportTime)).toEqual(["09:41", "11:22", "15:12", "18:27"]);
    expect(clockOf("Thu 09:40")).toBe("09:40");
  });
});

describe("Module 8 reports: addresses", () => {
  it("builds the firm's invented addresses", () => {
    expect(firmDomain("Marlow Fenwick LLP")).toBe("marlowfenwick.example");
    expect(addressOf("Priya Nair", "marlowfenwick.example")).toBe("priya.nair@marlowfenwick.example");
    expect(addressOf("Hannah", "marlowfenwick.example")).toBe("hannah@marlowfenwick.example");
  });
});
