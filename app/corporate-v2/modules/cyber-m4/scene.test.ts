import { describe, expect, it } from "vitest";
import type { ScenePractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_4 } from "@/app/cyber-awareness/manifests/module4";
import { DOWNLOAD, POPUP, chatOf, firmDomain, firmInitials, laptopDates, shortFirm } from "./laptopData";
import { LAPTOP_THINGS, flatten, hintOf, isRight, nextLabel, nextUncalled, settledToasts, spotOfThing, tally, thingOf, verdictOf, type Calls } from "./scene";

const SP = Object.values(AWARENESS_MODULE_4.tracks)[0]!.practise as ScenePractise;
const flat = flatten(SP);
const laptop = SP.views.find((v) => v.art === "laptop")!;

describe("Module 4's scene, as the manifest has it", () => {
  it("has the café's four spots then the laptop's six", () => {
    expect(SP.kind).toBe("scene");
    expect(SP.views.map((v) => [v.art, v.spots.length])).toEqual([
      ["cafe", 4],
      ["laptop", 6],
    ]);
    expect(flat.map((f) => f.g)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("puts each laptop thing on the spot it stands for", () => {
    const labels: Record<(typeof LAPTOP_THINGS)[number], RegExp> = {
      popup: /pop-up/i,
      download: /download/i,
      chat: /chat message/i,
      portal: /software app/i,
      restart: /restart/i,
      vpn: /shield/i,
    };
    laptop.spots.forEach((s, si) => expect(s.label).toMatch(labels[LAPTOP_THINGS[si]]));
    expect(flat.slice(0, 4).every((f) => thingOf(f, SP) === null)).toBe(true);
    expect(spotOfThing(flat, SP, "popup")).toBe(4);
    expect(spotOfThing(flat, SP, "vpn")).toBe(9);
  });

  it("shows the manifest's own words on the screen", () => {
    const seen = (t: (typeof LAPTOP_THINGS)[number]) => laptop.spots[LAPTOP_THINGS.indexOf(t)].seen;
    expect(seen("popup")).toContain(`${POPUP.title}. ${POPUP.body} ${POPUP.button}.`);
    expect(seen("download")).toContain(DOWNLOAD.name.replace(/\.exe$/, ""));
    const chat = chatOf(seen("chat"));
    expect(chat.name).toBe("Leah Brennan");
    expect(chat.text).toMatch(/^Nightmare, I left my work laptop on the train last night!.*Monday if it hasn't turned up\.$/);
  });
});

describe("marking, as the live player marks", () => {
  it("rights and wrongs each call", () => {
    const risky = laptop.spots[0];
    const fine = laptop.spots[5];
    expect(isRight(risky, "risk")).toBe(true);
    expect(isRight(risky, "fine")).toBe(false);
    expect(isRight(fine, "fine")).toBe(true);
    expect(isRight(fine, undefined)).toBe(false);
    expect(verdictOf(risky, "risk")).toEqual({ tone: "ok", title: "Right, this needs fixing." });
    expect(verdictOf(risky, "fine")).toEqual({ tone: "crit", title: "Not quite: this needs fixing." });
    expect(verdictOf(fine, "risk")).toEqual({ tone: "warn", title: "Fine as it is, in fact. Checking cost nothing." });
    expect(verdictOf(fine, "fine")).toEqual({ tone: "ok", title: "Right, this one is fine." });
  });

  it("finishes only when every spot has a call, right or wrong", () => {
    const calls: Calls = {};
    expect(tally(flat, calls)).toMatchObject({ total: 10, called: 0, risks: 7, done: false });
    expect(hintOf(tally(flat, calls))).toBe("0 of 10 checked");
    flat.forEach((f) => (calls[f.g] = "risk"));
    const t = tally(flat, calls);
    expect(t).toMatchObject({ called: 10, right: 7, done: true });
    expect(hintOf(t)).toBe("All 10 checked: 7 needed fixing. You called 7 of 10 right.");
  });

  it("goes round to the next spot with no call", () => {
    expect(nextUncalled(null, {}, 10)).toBe(0);
    expect(nextUncalled(3, {}, 10)).toBe(4);
    expect(nextUncalled(9, { 0: "risk" }, 10)).toBe(1);
    const all: Calls = Object.fromEntries(flat.map((f) => [f.g, "fine"]));
    expect(nextUncalled(2, all, 10)).toBe(null);
    expect(nextLabel(flat, 3, 4, (vi) => SP.views[vi].label)).toBe("Next: Your screen");
    expect(nextLabel(flat, 4, 5, (vi) => SP.views[vi].label)).toBe("Next spot");
  });
});

describe("the laptop's details", () => {
  it("dates the restart reminder three weeks after the updates, a week past the deadline", () => {
    expect(laptopDates(new Date(2026, 11, 4))).toEqual({ date: "04/12/2026", deadline: "27/11/2026", updateMonth: "2026-11" });
    expect(laptopDates(new Date(2027, 0, 5))).toEqual({ date: "05/01/2027", deadline: "29/12/2026", updateMonth: "2026-12" });
  });

  it("names the firm the way its own software would", () => {
    expect(shortFirm("Marlow Fenwick LLP")).toBe("Marlow Fenwick");
    expect(firmInitials("Marlow Fenwick LLP")).toBe("MF");
    expect(firmDomain("Marlow Fenwick LLP")).toBe("marlowfenwick.example");
    expect(shortFirm("your firm")).toBe("your firm");
  });
});

describe("the laptop toasts", () => {
  const chatG = spotOfThing(flat, SP, "chat")!;
  const restartG = spotOfThing(flat, SP, "restart")!;

  it("stay up until their spot is answered", () => {
    expect(settledToasts(flat, SP, {}, null)).toEqual([]);
    expect(settledToasts(flat, SP, {}, chatG + 1)).toEqual([]);
  });

  it("stay up while the learner is still on the answered spot", () => {
    expect(settledToasts(flat, SP, { [chatG]: "risk" }, chatG)).toEqual([]);
  });

  it("go away once the learner moves on, and come back on a return", () => {
    const calls: Calls = { [chatG]: "risk", [restartG]: "fine" };
    expect(settledToasts(flat, SP, calls, 0)).toEqual(["chat", "restart"]);
    expect(settledToasts(flat, SP, calls, restartG)).toEqual(["chat"]);
    expect(settledToasts(flat, SP, calls, chatG)).toEqual(["restart"]);
  });
});
