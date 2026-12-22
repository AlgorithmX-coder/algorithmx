import { describe, expect, it } from "vitest";
import type { CallsPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_7 } from "@/app/cyber-awareness/manifests/module7";
import { callDate, clockOf, coachOptionsAt, datedClock, displayName, framing, hangUpAt, headline, phoneDisplay, redButtonAt, rightOn, scriptOf, stampOf, teamsExternal, walkCall } from "./logic";
import { ringingTask } from "./logic";

const CALLS = (Object.values(AWARENESS_MODULE_7.tracks)[0]!.practise as CallsPractise).calls;
const byCaller = (name: string, genuine?: boolean) => CALLS.findIndex((c) => c.caller === name && (genuine === undefined || c.genuine === genuine));
const DEV = byCaller("Dev Sharma");
const FAKE_HELEN = byCaller("Helen Ashworth", false);
const REAL_HELEN = byCaller("Helen Ashworth", true);
const MARCUS = byCaller("Marcus Reid");
const GRACE = byCaller("Grace Mensah");

describe("the red button", () => {
  it("is the best response that ends the call to ring back, at every turn that has one", () => {
    const found: string[] = [];
    CALLS.forEach((c) =>
      c.turns.forEach((tn, ti) => {
        const h = hangUpAt(c, ti);
        if (h === null) return;
        expect(tn.options[h].grade).toBe("best");
        expect(tn.options[h].next).toBeUndefined();
        found.push(tn.options[h].label);
      }),
    );
    expect(found).toEqual([
      "Call the service desk back",
      "Hang up and ring the desk yourself",
      "Say you'll call her back",
      "End the call and ring Helen's usual number",
      "Call her back on her mobile",
      "Ring his usual mobile",
      "Hang up and ring his usual mobile",
      "Call the service desk back",
    ]);
  });

  it("works at every turn of every call", () => {
    CALLS.forEach((c) => c.turns.forEach((_, ti) => expect(redButtonAt(c, ti)).not.toBeNull()));
  });

  it("ends the call at every turn, so Leave leaves on the first press (fake Helen, first turn: UAT 22 Dec item 48)", () => {
    const c = CALLS[FAKE_HELEN];
    const oi = redButtonAt(c, 0)!;
    expect(hangUpAt(c, 0)).toBe(oi);
    expect(c.turns[0].options[oi].label).toBe("Say you'll call her back");
    expect(c.turns[0].options[oi].next).toBeUndefined();
    expect(walkCall(c, [oi]).ended).toBe(true);
    CALLS.forEach((cl) => cl.turns.forEach((_, ti) => expect(cl.turns[ti].options[redButtonAt(cl, ti)!].next, `${cl.caller} turn ${ti}`).toBeUndefined()));
  });

  it("is not repeated in the coach where it ends the call", () => {
    CALLS.forEach((c) =>
      c.turns.forEach((tn, ti) => {
        const h = hangUpAt(c, ti);
        const opts = coachOptionsAt(c, ti);
        expect(opts.length).toBe(tn.options.length - (h === null ? 0 : 1));
        if (h !== null) expect(opts).not.toContain(h);
      }),
    );
  });

  it("in Cyber Awareness offers every response, so the best one is always a choice (UAT 22 Dec items 40, 42, 44, 45)", () => {
    CALLS.forEach((c) =>
      c.turns.forEach((tn, ti) => {
        const opts = coachOptionsAt(c, ti, true);
        expect(opts).toEqual(tn.options.map((_, i) => i));
        /* the best response the verdict names is on the list */
        const best = tn.options.findIndex((o) => o.grade === "best");
        expect(opts).toContain(best);
        /* and the red button still gives the hang-up */
        const h = hangUpAt(c, ti);
        if (h !== null) expect(opts).toContain(h);
      }),
    );
    const labels = (name: string, ti: number) => {
      const c = CALLS[byCaller(name, name === "Helen Ashworth" ? false : undefined)];
      return coachOptionsAt(c, ti, true).map((i) => c.turns[ti].options[i].label);
    };
    /* the tester's cases */
    expect(labels("Dev Sharma", 0)).toContain("Call the service desk back");
    expect(labels("Dev Sharma", 1)).toContain("Hang up and ring the desk yourself");
    expect(labels("Helen Ashworth", 1)).toContain("End the call and ring Helen's usual number");
    expect(labels("Marcus Reid", 0)).toContain("Ring his usual mobile");
    expect(labels("Marcus Reid", 1)).toContain("Hang up and ring his usual mobile");
    expect(labels("Grace Mensah", 0)).toEqual(["Refuse and report a fake", "Call the service desk back", "Do it while she waits"]);
  });

  it("never stands for a wrong hang-up (the genuine Helen's 'Hang up and report a deepfake')", () => {
    const c = CALLS[REAL_HELEN];
    const oi = redButtonAt(c, 0)!;
    expect(c.turns[0].options[oi].label).toBe("Call her back on her mobile");
    expect(coachOptionsAt(c, 0).map((i) => c.turns[0].options[i].label)).toContain("Hang up and report a deepfake");
  });
});

describe("walking a call (the live player's rules)", () => {
  it("ends on a pick without next and scores the worst pick", () => {
    const c = CALLS[DEV];
    const w = walkCall(c, [2, 1]); // ticket (ok) then say no (ok)
    expect(w.ended).toBe(true);
    expect(rightOn(w)).toBe(true);
    expect(stampOf(w)).toBe("safe");
    const bad = walkCall(c, [1]); // go along with it
    expect(bad.ended).toBe(true);
    expect(rightOn(bad)).toBe(false);
    expect(stampOf(bad)).toBe("wrong");
    const best = walkCall(c, [0, 2]);
    expect(stampOf(best)).toBe("best");
  });

  it("words the verdict exactly as the live player", () => {
    const c = CALLS[DEV];
    expect(headline(c, c.turns[0].options[0], 0)).toBe("Correct.");
    expect(headline(c, c.turns[0].options[2], 0)).toBe("Safe, but not the strongest move. Best: Ask something only Dev would know.");
    expect(headline(c, c.turns[0].options[1], 0)).toBe("Not quite. Best: Ask something only Dev would know.");
  });
});

describe("the captions", () => {
  it("are the opening, then your line and their reply for each pick", () => {
    const c = CALLS[DEV];
    const { lines, ends } = scriptOf(c, walkCall(c, [0, 2]));
    expect(lines.map((l) => l.who)).toEqual(["them", "them", "you", "them", "you", "them"]);
    expect(lines[2].text).toBe(c.turns[0].options[0].say);
    expect(lines[3].text).toBe(c.turns[0].options[0].reply);
    expect(ends).toEqual([4, 6]);
  });

  it("skip a reply the manifest does not give", () => {
    const c = CALLS[DEV];
    const { lines, ends } = scriptOf(c, walkCall(c, [0, 0])); // give him the code: no reply
    expect(lines.length).toBe(5);
    expect(ends).toEqual([4, 5]);
  });
});

describe("while a call rings (UAT 22 Dec item 38)", () => {
  it("asks for the call to be answered once Decline, Message or Remind Me is pressed", () => {
    expect(ringingTask(false)).toMatch(/^Answer the call\./);
    expect(ringingTask(true)).toMatch(/^Answer this one to practise\./);
    expect(ringingTask(true)).toMatch(/declining and then ringing back on a number you look up yourself is a safe move/);
    expect(ringingTask(true)).not.toMatch(/\u2014|firm/);
  });
});

describe("what the screens show", () => {
  it("shows a contact by its contact name and an unknown number as the number", () => {
    expect(phoneDisplay(CALLS[DEV])).toMatchObject({ name: "IT Service Desk", number: "01632 960100", contact: true, label: "work" });
    expect(phoneDisplay(CALLS[GRACE])).toMatchObject({ name: "Grace Mensah", number: "01632 960118", contact: true });
    expect(phoneDisplay(CALLS[MARCUS])).toMatchObject({ name: "07700 900374", number: "07700 900374", contact: false, maybe: "Marcus Reid" });
  });

  it("marks the new account as External in Teams, and the firm account not", () => {
    expect(teamsExternal(CALLS[FAKE_HELEN])).toBe(true);
    expect(teamsExternal(CALLS[REAL_HELEN])).toBe(false);
  });

  it("shows people by name only", () => {
    expect(displayName("Tom Hale, Finance Director")).toBe("Tom Hale");
  });

  it("puts each call on its day in the week ending Friday 4 December 2026", () => {
    expect(clockOf("Mon 09:10")).toEqual({ time: "09:10", date: "30/11/2026" });
    expect(clockOf("Fri 10:20")).toEqual({ time: "10:20", date: "04/12/2026" });
  });
});

describe("framing", () => {
  it("words a single call as one call and five as a week", () => {
    expect(framing(1)).toMatchObject({ eyebrow: "Practise · one incoming call", summaryTitle: "That was the call.", toSummary: "See how it went" });
    expect(framing(5)).toMatchObject({ eyebrow: "Practise · a week of incoming calls", summaryTitle: "That was your week.", toSummary: "See your week" });
  });
});

describe("a week dated from today", () => {
  it("puts a Friday call on the day after the last Thursday on or before today, every day of the week", () => {
    for (let k = 0; k < 14; k++) {
      const today = new Date(2026, 11, 7 + k, 9, 30);
      const meeting = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      meeting.setDate(meeting.getDate() - ((meeting.getDay() - 4 + 7) % 7));
      const call = callDate("Fri 11:20", "Thu", today);
      expect(call.getDay()).toBe(5);
      expect((call.getTime() - meeting.getTime()) / 86400000).toBe(1);
    }
  });

  it("shows the date as the taskbar and lock screen do", () => {
    expect(datedClock("Fri 11:20", new Date(2026, 11, 11))).toEqual({ time: "11:20", date: "11/12/2026", lock: "Friday 11 December" });
  });

  it("leaves Cyber Awareness on its fixed week", () => {
    expect((Object.values(AWARENESS_MODULE_7.tracks)[0]!.practise as CallsPractise).after).toBeUndefined();
  });
});
