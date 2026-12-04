import { describe, expect, it } from "vitest";
import { callClock, formatDialled, groupNotifications, monogram, moreLabel, sameNumber, waNumber, wordsShown, type PhoneNotification } from "./logic";

const n = (id: string, app: PhoneNotification["app"], group?: string): PhoneNotification => ({ id, app, when: "now", group });

describe("groupNotifications", () => {
  it("stacks by app, newest group first, newest item on top", () => {
    const g = groupNotifications([n("a5", "authenticator"), n("w1", "whatsapp"), n("a4", "authenticator"), n("a3", "authenticator")]);
    expect(g.map((x) => x.key)).toEqual(["authenticator", "whatsapp"]);
    expect(g[0].items.map((x) => x.id)).toEqual(["a5", "a4", "a3"]);
  });
  it("keeps separate threads of one app apart", () => {
    const g = groupNotifications([n("m1", "messages", "laura"), n("m2", "messages", "tom")]);
    expect(g).toHaveLength(2);
  });
});

describe("labels and numbers", () => {
  it("counts the rest of a stack", () => {
    expect(moreLabel(1)).toBe("");
    expect(moreLabel(2)).toBe("1 more notification");
    expect(moreLabel(5)).toBe("4 more notifications");
  });
  it("shows a UK mobile the way WhatsApp does", () => {
    expect(waNumber("07700 900631")).toBe("+44 7700 900631");
    expect(waNumber("+44 7700 900631")).toBe("+44 7700 900631");
    expect(waNumber("IT Desk")).toBe("IT Desk");
  });
  it("groups dialled digits", () => {
    expect(formatDialled("01632960552")).toBe("01632 960552");
    expect(formatDialled("07700900374")).toBe("07700 900374");
    expect(formatDialled("999")).toBe("999");
  });
  it("matches a dialled number with the one on file", () => {
    expect(sameNumber("01632960552", "01632 960552")).toBe(true);
    expect(sameNumber("+44 1632 960552", "01632 960552")).toBe(true);
    expect(sameNumber("01632960553", "01632 960552")).toBe(false);
    expect(sameNumber("", "")).toBe(false);
  });
  it("formats the call clock", () => {
    expect(callClock(7)).toBe("00:07");
    expect(callClock(84)).toBe("01:24");
    expect(callClock(3725)).toBe("1:02:05");
  });
  it("makes monograms from names", () => {
    expect(monogram("Dev Sharma")).toBe("DS");
    expect(monogram("Laura Benn, Client Services Director")).toBe("LB");
    expect(monogram("IT Service Desk")).toBe("ID");
    expect(monogram("07700 900374")).toBe("");
  });
  it("writes captions in word by word", () => {
    expect(wordsShown("one two three", 0)).toBe(1);
    expect(wordsShown("one two three", 500, 240)).toBe(3);
    expect(wordsShown("one two three", 99999)).toBe(3);
  });
});
