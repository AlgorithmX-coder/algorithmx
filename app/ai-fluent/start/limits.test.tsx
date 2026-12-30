import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push() {}, refresh() {} }) }));

import LibraryPicker from "./LibraryPicker";
import { pickLimit, progressMarks, workLead } from "./limits";
import { MAX_CHOSEN, MIN_CHOSEN_PASSED, libraryFor } from "../library/catalogue";

/* The picker's limits (four to ten at one time), its lead lines, and the
 * Done and Started marks it shows in edit mode. */

const modules = libraryFor(true).filter((m) => m.available);
const choosable = modules.filter((m) => m.group === "skill" || m.group === "job").map((m) => m.n);
const at = new Date("2026-12-20T10:00:00Z");

function picker(picks: number[], marks = {}, editing = true) {
  return renderToStaticMarkup(
    <LibraryPicker modules={modules} saved={{ tool: "copilot", toolPlan: "company:m365-premium", picks }} startAtWork editing={editing} marks={marks} />,
  ).replace(/<!-- -->/g, "");
}
const cardOf = (html: string, n: number) => {
  const title = modules.find((m) => m.n === n)!.title;
  const i = html.indexOf(`${title}, <span`);
  const start = html.lastIndexOf("<button", i);
  return html.slice(start, html.indexOf("</button>", i));
};

describe("pickLimit", () => {
  it("is four to ten at one time", () => {
    expect(MIN_CHOSEN_PASSED).toBe(4);
    expect(MAX_CHOSEN).toBe(10);
    expect(pickLimit(3, 60)).toMatchObject({ short: 1, over: 0, full: false, canSave: false, line: "Choose 1 more to start." });
    expect(pickLimit(4, 60)).toMatchObject({ short: 0, full: false, canSave: true, line: null });
    expect(pickLimit(9, 60)).toMatchObject({ full: false, canSave: true, line: null });
    expect(pickLimit(10, 60)).toMatchObject({ full: true, canSave: true, line: "You have 10, the most at one time. Untick one to add another." });
    expect(pickLimit(12, 60)).toMatchObject({ over: 2, full: true, canSave: false });
    expect(pickLimit(12, 60).line).toMatch(/Untick 2 to save\.$/);
  });
  it("needs all of them while fewer than four are open", () => {
    expect(pickLimit(2, 2)).toMatchObject({ short: 0, canSave: true });
  });
});

describe("the lead line", () => {
  it("says four to ten the first time, and the new rule when editing", () => {
    expect(workLead(false, 4)).toBe("Tick the things you do. Each one is a short module on that task. Choose 4 to 10, and change them any time.");
    expect(workLead(true, 4)).toBe("Tick or untick as you like. Up to 10 at a time. Your progress in a module is kept if you add it back.");
    for (const s of [workLead(false, 4), workLead(true, 4), pickLimit(10, 60).line!, pickLimit(12, 60).line!]) expect(s).not.toMatch(/—|–/);
  });
});

describe("progressMarks", () => {
  it("marks passed modules Done and begun ones Started; a module only opened gets nothing", () => {
    const marks = progressMarks([
      { module: 201, phase: "DONE", screen: 3, completedAt: at },
      { module: 202, phase: "PRACTISE", screen: 0, completedAt: null },
      { module: 203, phase: "LEARN", screen: 2, completedAt: null },
      { module: 204, phase: "LEARN", screen: 0, completedAt: null },
    ]);
    expect(marks).toEqual({ 201: "done", 202: "started", 203: "started" });
  });
});

describe("the picker at the limit", () => {
  const ten = choosable.slice(0, 10);
  it("shows n of 10 chosen", () => {
    expect(picker(choosable.slice(0, 6))).toContain("<b>6 of 10 chosen</b>");
  });
  it("at ten, an unticked card stays focusable but cannot be ticked, and the bar says why", () => {
    const html = picker(ten);
    expect(html).toContain("<b>10 of 10 chosen</b>");
    expect(html).toContain('id="lp-limit"');
    expect(html).toContain("You have 10, the most at one time. Untick one to add another.");
    const off = cardOf(html, choosable[10]);
    expect(off).toContain('aria-disabled="true"');
    expect(off).toContain('aria-describedby="lp-limit"');
    expect(off).not.toMatch(/ disabled=""/);
    /* a ticked card can still be unticked */
    expect(cardOf(html, ten[0])).not.toContain("aria-disabled");
    expect(html).toMatch(/<button type="button" class="lp-btn">Save my course/);
  });
  it("below ten nothing is locked", () => {
    expect(picker(choosable.slice(0, 9))).not.toContain("aria-disabled");
  });
  it("someone saved with more than ten sees them all ticked, Save off, and how many to untick", () => {
    const html = picker(choosable.slice(0, 12));
    expect(html).toContain("<b>12 of 10 chosen</b>");
    expect(html).toMatch(/Untick 2 to save\./);
    expect(html).toMatch(/<button type="button" class="lp-btn" disabled="">Save my course/);
    for (const n of choosable.slice(0, 12)) expect(cardOf(html, n)).toContain('aria-pressed="true"');
  });
});

describe("the picker in edit mode", () => {
  it("says Done or Started on the modules the learner has progress in", () => {
    const [a, b, c] = choosable;
    const html = picker([a, b, c, choosable[3]], { [a]: "done", [c]: "started" });
    expect(cardOf(html, a)).toContain('<i class="lp-mark" data-mark="done">Done</i>');
    expect(cardOf(html, c)).toContain('<i class="lp-mark" data-mark="started">Started</i>');
    expect(cardOf(html, b)).not.toContain("lp-mark");
    expect(html).toContain("Tick or untick as you like. Up to 10 at a time. Your progress in a module is kept if you add it back.");
  });
  it("a first-time learner sees choose 4 to 10", () => {
    expect(picker([], {}, false)).toContain("Choose 4 to 10, and change them any time.");
  });
});
