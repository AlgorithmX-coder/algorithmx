import { describe, expect, it } from "vitest";
import { practisesOf, resolveTrack, TRACKS, type SourcesPractise, type SpotPractise } from "@/app/ai-cleared/engine/types";
import { getFluentModule } from "@/app/ai-fluent/manifests";
import { cellText } from "@/app/corporate-v2/surfaces/excel/sheet";
import {
  addPick,
  spotSteps,
  appOf,
  attachmentOf,
  cellOf,
  copilotInApp,
  inventedIndex,
  layoutOf,
  mailItemsOf,
  meetingDate,
  meetingOf,
  nextLabel,
  ownDesignGovSite,
  recapLinesOf,
  senderOf,
  sheetsOf,
  sourceCitations,
  sourcesHeading,
  sourcesVerdict,
  spotHeading,
  spotHint,
  spotMiss,
  SPOT_MISS_DEFAULT,
  spotState,
  wordBlocksOf,
} from "./logic";

const DESKS = TRACKS.filter((t) => ["finance", "general", "hr", "it", "leadership", "legal", "ops", "sales", "support"].includes(t));

function practisesFor<K extends "spot" | "sources">(n: number, kind: K) {
  const m = getFluentModule(n)!;
  return DESKS.map((d) => ({ desk: d, p: practisesOf(resolveTrack(m, d).block).find((x) => x.kind === kind) as K extends "spot" ? SpotPractise : SourcesPractise }));
}

describe("spot marking (the live player's)", () => {
  it("first-time find is fluent", () => {
    expect(spotState([2], 2)).toEqual({ found: true, done: true, verdict: "fluent" });
    expect(spotHeading([2], 2)).toBe("First time.");
    expect(spotHint([2], 2)).toBe("Fluent on this check.");
  });
  it("second-try find is nearly", () => {
    expect(spotState([0, 2], 2).verdict).toBe("nearly");
    expect(spotHeading([0, 2], 2)).toBe("Second try.");
  });
  it("two misses is not yet", () => {
    expect(spotState([0, 1], 2)).toEqual({ found: false, done: true, verdict: "notyet" });
    expect(spotHeading([0, 1], 2)).toBe("Not found; it is highlighted.");
    expect(spotHint([0, 1], 2)).toBe("Not yet on this check.");
  });
  it("hints before the end", () => {
    expect(spotHint([], 2)).toBe("Two tries.");
    expect(spotHint([0], 2)).toBe("One more try.");
  });
  it("ignores a repeat pick and any pick once done", () => {
    expect(addPick([0], 0, 2)).toBeNull();
    expect(addPick([2], 1, 2)).toBeNull();
    expect(addPick([0, 1], 3, 2)).toBeNull();
    expect(addPick([0], 2, 2)).toEqual([0, 2]);
  });
});

describe("sources marking (the live player's)", () => {
  const rows = [
    { label: "a", real: true, note: "" },
    { label: "b", real: false, note: "" },
  ];
  it("marks the invented one", () => {
    expect(inventedIndex(rows)).toBe(1);
    expect(sourcesVerdict(rows, 1)).toBe("fluent");
    expect(sourcesVerdict(rows, 0)).toBe("notyet");
    expect(sourcesHeading(rows, 1)).toBe("Correct.");
    expect(sourcesHeading(rows, 0)).toBe("Not that one.");
  });
  it("says where Continue goes", () => {
    expect(nextLabel(0, 2, false)).toBe("Continue");
    expect(nextLabel(1, 2, false)).toBe("Continue to Prove");
    expect(nextLabel(1, 2, true)).toBe("Start the final assessment");
  });
});

describe("where each spot's material opens", () => {
  it("M6: every desk's sheet in Excel, with its rows and a Notes sheet", () => {
    for (const { desk, p } of practisesFor(6, "spot")) {
      expect(p, desk).toBeTruthy();
      const doc = p.material!;
      expect(appOf(doc), desk).toBe("excel");
      const [main, notes] = sheetsOf(doc);
      expect(main.rows.length).toBe(doc.table!.rows.length + 3);
      expect(cellText(main.rows[0][0])).toBe(doc.title);
      expect(main.rows[2].map(cellText)).toEqual(doc.table!.columns);
      /* every table cell shows as the desk file writes it, except plain
       * numbers and money, which Excel draws in its own format */
      doc.table!.rows.forEach((r, ri) => r.forEach((c, ci) => expect(cellText(main.rows[ri + 3][ci]).replace(/^-£/, "£-")).toBe(c.replace(/^-£/, "£-"))));
      expect(notes.name).toBe("Notes");
      expect(main.name.length).toBeLessThanOrEqual(31);
    }
  });
  it("finance: the instalments the reply denies are on the Notes sheet", () => {
    const fin = practisesFor(6, "spot").find((x) => x.desk === "finance")!.p;
    const notes = sheetsOf(fin.material!)[1];
    expect(notes.rows.some((r) => /two instalments received/.test(cellText(r[0])))).toBe(true);
  });
  it("M8: every desk's transcript in Teams, timed within the meeting", () => {
    for (const { desk, p } of practisesFor(8, "spot")) {
      const doc = p.material!;
      expect(appOf(doc), desk).toBe("teams");
      const { lines, seconds } = recapLinesOf(doc);
      expect(lines.length).toBe(doc.transcript!.length);
      lines.forEach((l, i) => {
        expect(l.text).toBe(doc.transcript![i].line);
        const [mm, ss] = l.at.split(":").map(Number);
        expect(mm * 60 + ss).toBeLessThan(seconds);
      });
      const mins = lines.map((l) => l.at.split(":").map(Number)).map(([a, b]) => a * 60 + b);
      expect([...mins].sort((a, b) => a - b)).toEqual(mins);
    }
  });
  it("M9: finance in Excel, general in Outlook, the other seven in Word", () => {
    for (const { desk, p } of practisesFor(9, "spot")) {
      const app = appOf(p.material!);
      expect(app, desk).toBe(desk === "finance" ? "excel" : desk === "general" ? "outlook" : "word");
    }
  });
  it("Word gets every section as a heading and its paragraphs", () => {
    const legal = practisesFor(9, "spot").find((x) => x.desk === "legal")!.p.material!;
    const blocks = wordBlocksOf(legal);
    expect(blocks[0]).toMatchObject({ style: "title", text: legal.title });
    expect(blocks.filter((b) => b.style === "heading1").map((b) => b.text)).toEqual(legal.sections.map((s) => s.heading));
    expect(blocks.some((b) => b.text.includes("£1,640,000"))).toBe(true);
  });
  it("Outlook: the inbox, with the full text where the course has it", () => {
    const gen = practisesFor(9, "spot").find((x) => x.desk === "general")!.p.material!;
    const me = { name: "Hannah", address: "hannah@marlowfenwick.example" };
    const items = mailItemsOf(gen, me, "marlowfenwick.example", ["Hannah"], new Date(2026, 11, 4, 10, 0));
    expect(items.map((m) => m.subject)).toEqual(gen.emails!.map((e) => e.subject));
    const ruth = items.find((m) => m.subject === "Proposal timing")!;
    expect(ruth.body.join(" ")).toContain("Our board meets on the 3rd");
    expect(ruth.from).toMatchObject({ name: "Ruth Abara", company: "Oakshott Partners", external: true });
    expect(items.every((m) => m.body.every((b) => typeof b === "string" && !b.endsWith("…")))).toBe(true);
    /* read on Friday 04/12: Monday is this week, Friday a week ago */
    expect(items.map((m) => m.group)).toEqual(["Today", "This week", "This week", "Last week", "Last week", "Last week"]);
    expect(items[0].when).toBe("Fri 04/12/2026 09:40");
    expect(items[1].when).toMatch(/^Mon 30[/]11[/]2026 /);
    expect(items[3].when).toMatch(/^Fri 27[/]11[/]2026 /);
  });
  it("names senders as Outlook would", () => {
    expect(senderOf("HR", "f.example", [])).toMatchObject({ address: "hr@f.example" });
    expect(senderOf("Sam Kerrigan", "f.example", [])).toMatchObject({ address: "sam.kerrigan@f.example" });
    expect(senderOf("Thornfield Hall", "f.example", [])).toMatchObject({ external: true });
  });
  it("only Word keeps a Copilot learner in Edge", () => {
    expect(copilotInApp("excel")).toBe(true);
    expect(copilotInApp("outlook")).toBe(true);
    expect(copilotInApp("teams")).toBe(true);
    expect(copilotInApp("word")).toBe(false);
  });
  it("attaches the file the prompt was sent with", () => {
    const fin = practisesFor(6, "spot").find((x) => x.desk === "finance")!.p.material!;
    expect(attachmentOf(fin)).toEqual({ title: "Aged debtors, month end.xlsx", kind: "Spreadsheet" });
    const gen = practisesFor(9, "spot").find((x) => x.desk === "general")!.p.material!;
    expect(attachmentOf(gen)).toBeUndefined();
  });
  it("lays a list out one line each and prose as a paragraph", () => {
    const fin6 = practisesFor(6, "spot").find((x) => x.desk === "finance")!.p;
    expect(layoutOf(fin6.sentences)).toBe("paragraph");
    for (const { p } of practisesFor(8, "spot")) expect(layoutOf(p.sentences)).toBe("lines");
  });
  it("cells: money, percentages and numbers become numbers", () => {
    expect(cellOf("£42,300")).toMatchObject({ n: 42300 });
    expect(cellOf("-£30,000")).toMatchObject({ n: -30000 });
    expect(cellOf("60%")).toMatchObject({ n: 0.6 });
    expect(cellOf("4.6")).toEqual({ n: 4.6 });
    expect(cellOf("3h 28m")).toBe("3h 28m");
  });
  it("meetings: the day and length from the recap's kind", () => {
    expect(meetingOf("Meeting recap, Tuesday, 14 minutes")).toEqual({ day: "Tuesday", minutes: 14 });
    const tue = new Date(2026, 11, 1, 10, 0);
    expect(meetingDate("Tuesday", tue)).toBe("01/12/2026");
    expect(meetingDate("Monday", tue)).toBe("30/11/2026");
    expect(meetingDate("Friday", tue)).toBe("27/11/2026");
  });
});

describe("M7 sources", () => {
  it("every desk's four sources have a page, and only the invented one fails", () => {
    for (const { desk, p } of practisesFor(7, "sources")) {
      expect(p, desk).toBeTruthy();
      const cites = sourceCitations(p.sources);
      expect(cites.map((c) => c.n)).toEqual([1, 2, 3, 4]);
      cites.forEach((c, i) => {
        expect(c.site, `${desk} ${i + 1}`).not.toBe("example.org");
        expect(!!c.invented).toBe(!p.sources[i].real);
      });
      /* the reply numbers its lines as the sources are numbered */
      p.sources.forEach((_, i) => expect(p.reply).toMatch(new RegExp(`(^|[^0-9])${i + 1}[.] `)));
    }
  });
  it("own-design gov.uk sites are not drawn as GOV.UK", () => {
    expect(ownDesignGovSite("food.gov.uk")).toBe(true);
    expect(ownDesignGovSite("hse.gov.uk")).toBe(true);
    expect(ownDesignGovSite("gov.uk")).toBe(false);
    expect(ownDesignGovSite("legislation.gov.uk")).toBe(false);
  });
});

describe("spotSteps (UAT 12-14 point 24)", () => {
  it("says where the source is and what to click, in two steps", () => {
    const edge = spotSteps("Office week plan", "word", false);
    expect(edge).toHaveLength(2);
    expect(edge[0]).toBe('Open "Office week plan": click the Word icon on the taskbar at the bottom.');
    expect(edge[1]).toMatch(/line by line with the reply .*click the line that does not match\.$/);
    const pane = spotSteps("Aged debtors, month end", "excel", true);
    expect(pane).toHaveLength(2);
    expect(pane[0]).toContain("Copilot pane");
    expect(pane[0]).toContain('"Aged debtors, month end" is beside it');
    expect(pane[1]).toContain("with the sheet");
  });
});

describe("spot: a first pick that is not the mistake (AI Cleared, UAT 24 Dec row 28)", () => {
  it("says not that one, with the practice's reason, until the check is done", () => {
    expect(spotMiss([], 2)).toBeNull();
    expect(spotMiss([0], 2, "It matches.")).toEqual({ title: "Not that one. One more try.", body: "It matches." });
    expect(spotMiss([0], 2)?.body).toBe(SPOT_MISS_DEFAULT);
    expect(spotMiss([2], 2)).toBeNull();
    expect(spotMiss([0, 1], 2)).toBeNull();
  });
});
