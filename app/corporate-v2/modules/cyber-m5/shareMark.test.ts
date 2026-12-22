import { describe, expect, it } from "vitest";
import { practisesOf, resolveTrack, type OutboxPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_5 } from "@/app/cyber-awareness/manifests/module5";
import { expiryDate, expiryText, monthGrid } from "@/app/corporate-v2/surfaces/web/ShareDialog";
import { applyLine, bestLabel, fixInDialog, headlineFor, lineFixed, outboxVerdict, pickLabel, shareCopyPick } from "./logic";
import { shareOf, type Ctx } from "./content";

/* Practise 4, the signed contracts folder: shared by "Anyone with the
 * link" with no end date. Both lines have to be put right in the dialog
 * itself, and the learner picks the end date. */

const outbox = practisesOf(resolveTrack(AWARENESS_MODULE_5, "general").block)[0] as OutboxPractise;
const items = outbox.items;
const contracts = items.findIndex((x) => x.title.startsWith("Signed contracts"));
const board = items.findIndex((x) => x.title.startsWith("Board pack"));
const it3 = items[contracts];
const label = (id: string) => it3.parts.find((p) => p.id === id)?.label ?? id;

const ctx: Ctx = {
  firmName: "Marlow Fenwick LLP",
  learnerName: "Hannah",
  domain: "marlowfenwick.example",
  me: { id: "me", name: "Hannah", address: "hannah@marlowfenwick.example" },
  now: new Date(2026, 11, 4),
  fill: (s) => s,
};
const start = shareOf(it3, ctx, false).state;
const onlyAdded = { ...start, link: { ...start.link, audience: "only-added" as const } };
const withDate = (s: typeof start, d: string | null) => ({ ...s, link: { ...s.link, expires: d } });

describe("Practise 4 is put right in the dialog", () => {
  it("is fixed in the dialog; the board pack (nothing wrong) is not", () => {
    expect(fixInDialog(it3)).toBe(true);
    expect(fixInDialog(items[board])).toBe(false);
    expect(items.filter((x) => x.kind === "email").some(fixInDialog)).toBe(false);
  });

  it("does not pass with Only people added and No expiration left (the tester's case)", () => {
    const pk = shareCopyPick(it3, start, onlyAdded);
    expect(pk).toEqual({ act: "fix", part: "access", missed: "ends" });
    expect(outboxVerdict(it3, pk)).toBe("part");
    expect(headlineFor(it3, "part", label, "ends")).toBe("Not quite. The line to fix: Access ends. Fixed for you.");
    expect(pickLabel(it3, pk, label)).toBe("Fixed: Who can open it, not Access ends");
  });

  it("passes only when the learner has set an end date as well", () => {
    const st = withDate(onlyAdded, "Friday, 11 December 2026");
    expect(lineFixed(it3, "access", st)).toBe(true);
    expect(lineFixed(it3, "ends", st)).toBe(true);
    const pk = shareCopyPick(it3, start, st);
    expect(outboxVerdict(it3, pk)).toBe("right");
    expect(pickLabel(it3, pk, label)).toBe("Fixed: Who can open it and Access ends");
    expect(bestLabel(it3, label)).toBe("Fix: Who can open it and Access ends");
  });

  it("a date alone, with the link still open to anyone, is not right", () => {
    const pk = shareCopyPick(it3, start, withDate(start, "Monday, 7 December 2026"));
    expect(pk).toEqual({ act: "fix", part: "ends", missed: "access" });
    expect(outboxVerdict(it3, pk)).toBe("part");
  });

  it("People in the company is not the same as only Jo", () => {
    const st = withDate({ ...start, link: { ...start.link, audience: "organisation" } }, "Friday, 11 December 2026");
    expect(lineFixed(it3, "access", st)).toBe(false);
    expect(outboxVerdict(it3, shareCopyPick(it3, start, st))).toBe("part");
  });

  it("Copy link with nothing changed sends it; changing only another line fixes the wrong line", () => {
    expect(shareCopyPick(it3, start, start)).toEqual({ act: "send" });
    expect(outboxVerdict(it3, shareCopyPick(it3, start, start))).toBe("sent");
    const perm = { ...start, link: { ...start.link, role: "edit" as const } };
    expect(shareCopyPick(it3, start, perm)).toEqual({ act: "fix", part: "perm" });
    expect(outboxVerdict(it3, shareCopyPick(it3, start, perm))).toBe("part");
  });

  it("the coach's Fix this puts Who can open it right, and opens the calendar for the date without setting it", () => {
    const a = applyLine(it3, "access", start);
    expect(a.state.link.audience).toBe("only-added");
    expect(a.calendar).toBe(false);
    const e = applyLine(it3, "ends", a.state);
    expect(e.calendar).toBe(true);
    expect(e.state.link.expires).toBeNull();
  });
});

describe("the expiry calendar", () => {
  it("prints and reads back a date as SharePoint shows it", () => {
    const d = new Date(2026, 11, 25);
    expect(expiryText(d)).toBe("Friday, 25 December 2026");
    expect(expiryDate("Friday, 25 December 2026")?.getTime()).toBe(d.getTime());
    expect(expiryDate(null)).toBeNull();
    expect(expiryDate("No expiration")).toBeNull();
  });

  it("lays a month out in whole weeks, Monday first", () => {
    const dec = monthGrid(2026, 11);
    expect(dec.length % 7).toBe(0);
    /* 1 December 2026 is a Tuesday: one blank before it. */
    expect(dec[0]).toBeNull();
    expect(dec[1]?.getDate()).toBe(1);
    expect(dec.filter(Boolean)).toHaveLength(31);
  });
});
