import { describe, expect, it } from "vitest";
import { practisesOf, resolveTrack, type OutboxPractise } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_5 } from "@/app/cyber-awareness/manifests/module5";
import {
  addressFor,
  addressesIn,
  audienceIn,
  bestLabel,
  countIn,
  domainOf,
  fileNameIn,
  headlineFor,
  hiddenTabIn,
  longDate,
  namesIn,
  outboxVerdict,
  parseAddress,
  pickLabel,
  roleIn,
  shareChange,
  tabsIn,
  trulyRedacted,
  weekdayIn,
} from "./logic";
import { attachmentOf, clientsOf, draftOf, hiddenIndex, pdfOf, shareOf, workbookOf, type Ctx } from "./content";

const outbox = practisesOf(resolveTrack(AWARENESS_MODULE_5, "general").block)[0] as OutboxPractise;
const items = outbox.items;
const label = (i: number) => (id: string) => items[i].parts.find((p) => p.id === id)?.label ?? id;

const NOW = new Date(2026, 11, 4); // Friday 4 December 2026
const ctx: Ctx = {
  firmName: "Marlow Fenwick LLP",
  learnerName: "Hannah",
  domain: "marlowfenwick.example",
  me: { id: "me", name: "Hannah", address: "hannah@marlowfenwick.example" },
  now: NOW,
  fill: (s) => s.replace(/\{\{firm\.name\}\}/g, "Marlow Fenwick LLP"),
};

describe("the manifest", () => {
  it("is the outbox with seven items, five emails and two shares", () => {
    expect(outbox.kind).toBe("outbox");
    expect(items).toHaveLength(7);
    expect(items.filter((x) => x.kind === "email")).toHaveLength(5);
    expect(items.filter((x) => x.kind === "share")).toHaveLength(2);
  });
});

describe("marking, as the live player marks it", () => {
  it("rewards sending a fine item and fixing a faulty one on a fault line", () => {
    expect(outboxVerdict(items[5], { act: "send" })).toBe("right");
    expect(outboxVerdict(items[5], { act: "fix", part: "to" })).toBe("held");
    expect(outboxVerdict(items[0], { act: "fix", part: "to" })).toBe("right");
    expect(outboxVerdict(items[0], { act: "fix", part: "file" })).toBe("part");
    expect(outboxVerdict(items[0], { act: "send" })).toBe("sent");
    expect(outboxVerdict(items[1], { act: "fix", part: "bcc" })).toBe("right");
    expect(outboxVerdict(items[1], { act: "fix", part: "to" })).toBe("right");
    expect(outboxVerdict(items[3], { act: "fix", part: "ends" })).toBe("right");
    expect(outboxVerdict(items[3], { act: "fix", part: "perm" })).toBe("part");
  });

  it("words the headlines and labels exactly as the live player", () => {
    expect(headlineFor(items[0], "right", label(0))).toBe("Right: held and fixed.");
    expect(headlineFor(items[5], "right", label(5))).toBe("Right, good to go.");
    expect(headlineFor(items[5], "held", label(5))).toBe("This one was fine to send. Checking cost nothing.");
    expect(headlineFor(items[2], "part", label(2))).toBe("Not quite. The line to fix: Attachment. Fixed for you.");
    expect(headlineFor(items[1], "sent", label(1))).toBe("Stopped before it went. The line to fix: Bcc.");
    expect(pickLabel(items[3], { act: "send" }, label(3))).toBe("Shared it");
    expect(pickLabel(items[0], { act: "fix", part: "to" }, label(0))).toBe("Fixed: To");
    expect(bestLabel(items[6], label(6))).toBe("Share it");
    expect(bestLabel(items[3], label(3))).toBe("Fix: Who can open it and Access ends");
  });
});

describe("reading the manifest's values", () => {
  it("parses addresses, counts, files and tabs", () => {
    expect(parseAddress("Sam Whitlock <sam.whitlock@harbourlets.example>")).toEqual({ name: "Sam Whitlock", address: "sam.whitlock@harbourlets.example" });
    expect(parseAddress("40 clients: Ashdown Bakery")).toBeNull();
    expect(countIn("40 clients: Ashdown Bakery, Birch Lane Dental")).toBe(40);
    expect(addressesIn("info@a.example, b@c.example and 37 more")).toEqual(["info@a.example", "b@c.example"]);
    expect(fileNameIn("Tate project costs.xlsx · tabs: Summary, Costs")).toBe("Tate project costs.xlsx");
    expect(fileNameIn("Incident report REDACTED.pdf, redacted again with a tool that removes the text")).toBe("Incident report REDACTED.pdf");
    expect(fileNameIn("Engagement letter, Holt & Daughters, signed FINAL.pdf")).toBe("Engagement letter, Holt & Daughters, signed FINAL.pdf");
    expect(tabsIn("Tate project costs.xlsx · tabs: Summary, Costs")).toEqual(["Summary", "Costs"]);
    expect(tabsIn("Tate costs for client.xlsx · tabs: Summary, Costs, copied into a new file")).toEqual(["Summary", "Costs"]);
    expect(hiddenTabIn("A third tab is hidden: Staff rates, with the name")).toBe("Staff rates");
    expect(namesIn("Ana Ruiz, Tom Kerr and Lena Ward, all inside your company")).toEqual(["Ana Ruiz", "Tom Kerr", "Lena Ward"]);
    expect(namesIn("Ana Ruiz, Tom Kerr and Lena Ward, all inside the firm")).toEqual(["Ana Ruiz", "Tom Kerr", "Lena Ward"]);
    expect(audienceIn("Anyone with the link")).toBe("anyone");
    expect(audienceIn("Only Jo Marsh, after she signs in")).toBe("only-added");
    expect(roleIn("View only, no download")).toBe("no-download");
    expect(roleIn("View only")).toBe("view");
  });

  it("gives the firm's addresses in the approved inbox's form", () => {
    expect(domainOf("Marlow Fenwick LLP")).toBe("marlowfenwick.example");
    expect(addressFor("Sam Fielding", "marlowfenwick.example")).toBe("sam.fielding@marlowfenwick.example");
  });

  it("finds the coming weekday and prints it as SharePoint does", () => {
    expect(longDate(weekdayIn("Friday, the day after the meeting", NOW)!)).toBe("Friday, 11 December 2026");
    expect(longDate(weekdayIn("Thursday", NOW)!)).toBe("Thursday, 10 December 2026");
    expect(weekdayIn("Never", NOW)).toBeNull();
  });

  it("removes the words under the boxes when redacted for real", () => {
    expect(trulyRedacted("Visitor: [[Ivo]], ok")).toBe("Visitor: [[   ]], ok");
  });
});

describe("what the apps show", () => {
  it("drafts the wrong Sam, external, and fixes him to Sam Fielding inside the firm", () => {
    const d = draftOf(items[0], ctx, false);
    expect(d.to).toEqual([{ id: "sam.whitlock@harbourlets.example", name: "Sam Whitlock", address: "sam.whitlock@harbourlets.example", external: true }]);
    expect(d.attachments.map((a) => a.name)).toEqual(["Lindell budget draft.xlsx"]);
    const f = draftOf(items[0], ctx, true);
    expect(f.to[0]).toMatchObject({ name: "Sam Fielding", address: "sam.fielding@marlowfenwick.example" });
    expect(f.to[0].external).toBeFalsy();
  });

  it("puts the forty clients in To, then in Bcc with the learner in To once fixed", () => {
    const c = clientsOf(items[1]);
    expect(c).toHaveLength(40);
    expect(c.slice(0, 3).map((r) => r.address)).toEqual(["info@ashdownbakery.example", "accounts@birchlanedental.example", "hello@moxleyflorists.example"]);
    /* The +37 opens the whole list (UAT 12-22): forty different, invented addresses. */
    expect(new Set(c.map((r) => r.address)).size).toBe(40);
    for (const r of c) expect(r.address).toMatch(/^[a-z]+@[a-z]+\.example$/);
    expect(c.map((r) => r.address).join(" ")).not.toMatch(/client\d+@/);
    const d = draftOf(items[1], ctx, false);
    expect(d.to).toHaveLength(40);
    expect(d.bcc).toHaveLength(0);
    expect(d.body[1]).toContain("Marlow Fenwick LLP");
    const f = draftOf(items[1], ctx, true);
    expect(f.to.map((r) => r.address)).toEqual(["hannah@marlowfenwick.example"]);
    expect(f.bcc).toHaveLength(40);
  });

  it("hides the Staff rates tab with the manifest's table, and drops it once fixed", () => {
    const wb = workbookOf(items[2], false);
    expect(wb.map((s) => s.name)).toEqual(["Summary", "Costs", "Staff rates"]);
    expect(hiddenIndex(wb)).toBe(2);
    expect(wb[2].rows[1]).toEqual(["Ada Example", "Senior", "£40,000"]);
    const fx = workbookOf(items[2], true);
    expect(fx.map((s) => s.name)).toEqual(["Summary", "Costs"]);
    expect(attachmentOf(items[2], true)?.name).toBe("Tate costs for client.xlsx");
    expect(workbookOf(items[0], false).filter((s) => s.hidden)).toHaveLength(0);
  });

  it("fills the Lindell budget under Income and Outgoings, with totals that add up (UAT 12-22)", () => {
    const [budget, ...rest] = workbookOf(items[0], false);
    expect(rest).toHaveLength(0);
    const rows = budget.rows.map((r) => r.map((c) => (typeof c === "string" ? c : c.v ?? c.n)));
    const at = (label: string) => rows.findIndex((r) => r[0] === label);
    const sum = (from: number, to: number) => rows.slice(from, to).reduce((a, r) => a + Number(r[1] ?? 0), 0);
    const inc = at("Income"), tInc = at("Total income"), out = at("Outgoings"), tOut = at("Total outgoings");
    expect(tInc - inc).toBeGreaterThan(2);
    expect(tOut - out).toBeGreaterThan(4);
    expect(rows[tInc][1]).toBe(sum(inc + 1, tInc));
    expect(rows[tOut][1]).toBe(sum(out + 1, tOut));
    expect(rows[at("Left over")][1]).toBe(Number(rows[tInc][1]) - Number(rows[tOut][1]));
  });

  it("draws the boxes over the manifest's words, and removes the words once fixed", () => {
    const text = (fixed: boolean) =>
      pdfOf(items[4], ctx, fixed)[0].blocks.flatMap((b) => (b.t === "p" ? [b.text] : [])).join(" ");
    expect(text(false)).toContain("[[Ivo Example]]");
    expect(text(true)).not.toContain("Ivo Example");
    expect(text(true)).toContain("First aid given on site.");
  });

  it("opens the Jo Marsh share as written, and as fixed", () => {
    const s = shareOf(items[3], ctx, false);
    expect(s.itemName).toBe("Signed contracts 2026");
    expect(s.itemKind).toBe("folder");
    expect(s.state.link).toEqual({ audience: "anyone", role: "view", expires: null });
    expect(s.state.people[1]).toMatchObject({ name: "Jo Marsh", email: "jo.marsh@fernhillfoods.example", external: true, role: "view" });
    const f = shareOf(items[3], ctx, true);
    expect(f.state.link.audience).toBe("only-added");
    expect(f.state.link.expires).toBe("Friday, 11 December 2026");
  });

  it("opens the board pack shared with the three directors, no download, ending Friday", () => {
    const s = shareOf(items[6], ctx, false);
    expect(s.itemKind).toBe("file");
    expect(s.state.people.slice(1).map((p) => [p.name, p.role])).toEqual([["Ana Ruiz", "no-download"], ["Tom Kerr", "no-download"], ["Lena Ward", "no-download"]]);
    expect(s.state.link.audience).toBe("only-added");
    expect(s.state.link.expires).toBe("Friday, 11 December 2026");
  });

  it("reads a change in the real share dialog as the line it touched", () => {
    const s = shareOf(items[3], ctx, false).state;
    expect(shareChange(s, { ...s, link: { ...s.link, audience: "only-added" } })).toBe("access");
    expect(shareChange(s, { ...s, link: { ...s.link, expires: "Friday, 11 December 2026" } })).toBe("ends");
    expect(shareChange(s, { ...s, people: s.people.map((p, i) => (i === 1 ? { ...p, role: "edit" } : p)) })).toBe("perm");
    expect(shareChange(s, { ...s })).toBeNull();
  });
});
