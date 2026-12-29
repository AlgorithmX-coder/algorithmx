import { describe, expect, it } from "vitest";
import type { ExtensionTask } from "./types";
import module01 from "./module01";
import { buildOnePager, classifyLine, classifyNote, emptyAnswer, markClassify, markTask, notYetLine, NOT_YET_DEFAULT, type ClassifyAnswer } from "./marking";

/* The classify kind on a small made-up task of its own, so these rules hold
 * for any module that uses it. */

type Classify = Extract<ExtensionTask, { kind: "classify" }>;

const task: Classify = {
  id: "sort",
  kind: "classify",
  title: "Sort the doors",
  minutes: 5,
  summary: "Say what each door is and what to do.",
  label: "Three doors",
  itemHead: "Door",
  fields: [
    { id: "what", label: "What it is", name: "what it is", miss: "Not what this door is.", options: [{ id: "web", label: "Web" }, { id: "mail", label: "Mail" }, { id: "remote", label: "Remote control" }] },
    { id: "act", label: "What to do", name: "what to do", miss: "Not the right step.", options: [{ id: "keep", label: "Keep it", short: "Keep" }, { id: "close", label: "Close it", short: "Close" }, { id: "vpn", label: "Only through the VPN", short: "VPN only" }] },
  ],
  items: [
    { id: "a", label: "Port 443", short: "port 443", accept: { what: ["web"], act: ["keep"] }, why: "The public needs it.", notes: { act: { close: "Close it and nobody can book." } } },
    { id: "b", label: "Port 25", short: "port 25", accept: { what: ["mail"], act: ["close"] }, why: "Nothing uses it.", miss: { what: "Port 25 is mail between servers." } },
    { id: "c", label: "Port 3389", accept: { what: ["remote"], act: ["vpn", "close"] }, why: "Only the owner needs it." },
  ],
  stuck: { nudge: "One door at a time.", hint: "Which ones are needed?", why: "Every open door can be tried.", answer: ["443 keep", "25 close", "3389 VPN"] },
};

const right = (): ClassifyAnswer => ({ a: { what: "web", act: "keep" }, b: { what: "mail", act: "close" }, c: { what: "remote", act: "vpn" } });

describe("classify: every field of every item is right or not, nothing is close enough", () => {
  it("passes the right answers, and any accepted alternative", () => {
    expect(markClassify(task, right()).ok).toBe(true);
    const alt = right();
    alt.c.act = "close";
    expect(markClassify(task, alt).ok).toBe(true);
    expect(markTask(task, right()).ok).toBe(true);
  });
  it("starts empty and does not pass with nothing chosen", () => {
    const empty = emptyAnswer(task) as ClassifyAnswer;
    expect(empty).toEqual({ a: { what: null, act: null }, b: { what: null, act: null }, c: { what: null, act: null } });
    const r = markClassify(task, empty);
    expect(r.complete).toBe(false);
    expect(r.ok).toBe(false);
    expect(r.items.a.blank).toEqual(["what", "act"]);
    expect(r.items.a.wrong).toEqual([]);
  });
  it("marks a wrong pick off, and a blank one blank, never wrong", () => {
    const a = right();
    a.a.act = "close";
    a.b.what = null;
    const r = markClassify(task, a);
    expect(r.items.a.fields).toEqual({ what: "right", act: "off" });
    expect(r.items.b.fields).toEqual({ what: "blank", act: "right" });
    expect(r.items.b.wrong).toEqual([]);
    expect(r.ok).toBe(false);
  });
});

describe("classify: the line under each item", () => {
  it("says not answered yet, naming the item, when nothing is chosen", () => {
    const empty = emptyAnswer(task) as ClassifyAnswer;
    const r = markClassify(task, empty);
    expect(classifyLine(task, r, empty, "a")).toEqual({ mark: "blank", text: "Not answered yet: choose what it is and what to do for port 443.", why: "", parts: [{ text: "Not answered yet: choose what it is and what to do for port 443." }] });
    // No short name: the label is used.
    expect(classifyLine(task, r, empty, "c").text).toBe("Not answered yet: choose what it is and what to do for Port 3389.");
  });
  it("says not finished when one field is left, and gives the reason for a wrong one", () => {
    const a = right();
    a.a.what = null;
    a.a.act = "close";
    const r = markClassify(task, a);
    expect(classifyLine(task, r, a, "a")).toEqual({ mark: "off", text: "Not finished: choose what it is for port 443. What to do: Close it and nobody can book.", why: "", parts: [{ text: "Not finished: choose what it is for port 443." }, { label: "What to do", text: "Close it and nobody can book." }] });
  });
  it("uses the item's note for that pick, then the item's line for the field, then the field's", () => {
    expect(classifyNote(task, "a", "act", "close")).toBe("Close it and nobody can book.");
    expect(classifyNote(task, "a", "act", "vpn")).toBe("Not the right step.");
    expect(classifyNote(task, "b", "what", "web")).toBe("Port 25 is mail between servers.");
    expect(classifyNote(task, "b", "act", "keep")).toBe("Not the right step.");
  });
  it("names each wrong field, so two wrong picks get two reasons", () => {
    const a = right();
    a.b = { what: "web", act: "keep" };
    const r = markClassify(task, a);
    expect(classifyLine(task, r, a, "b").text).toBe("What it is: Port 25 is mail between servers. What to do: Not the right step.");
  });
  it("drops a question mark from a field's label when it leads a reason", () => {
    const asked: Classify = { ...task, fields: [{ ...task.fields[0], label: "What is it?" }, task.fields[1]] };
    const a = right();
    a.b = { what: "web", act: "keep" };
    const r = markClassify(asked, a);
    expect(classifyLine(asked, r, a, "b").text).toBe("What is it: Port 25 is mail between servers. What to do: Not the right step.");
    expect(classifyLine(asked, r, a, "b").parts[0]).toEqual({ label: "What is it", text: "Port 25 is mail between servers." });
  });
  it("gives the reason once the item is right", () => {
    const a = right();
    const r = markClassify(task, a);
    expect(classifyLine(task, r, a, "b")).toEqual({ mark: "right", text: "Right. ", why: "Nothing uses it.", parts: [{ text: "Right. " }] });
  });
});

describe("classify: the not-yet line counts what is left", () => {
  it("names the items with a blank choice before anything else", () => {
    expect(notYetLine(task, emptyAnswer(task))).toBe("Port 443, port 25 and Port 3389 still have a choice left blank. Make every choice, then check again.");
    const a = right();
    a.b.act = null;
    a.a.act = "close";
    expect(notYetLine(task, a)).toBe("Port 25 still has a choice left blank. Make every choice, then check again.");
  });
  it("counts the choices that do not fit: one, or several", () => {
    const one = right();
    one.a.act = "close";
    expect(notYetLine(task, one)).toMatch(/^One choice does not fit yet: read the line under it, change it/);
    const two = right();
    two.a.act = "close";
    two.b.what = "web";
    expect(notYetLine(task, two)).toMatch(/^Two choices do not fit yet: read the line under each, change them/);
  });
  it("falls back to the general line otherwise", () => {
    expect(notYetLine(task, right())).toBe(NOT_YET_DEFAULT);
  });
});

describe("classify: the one-pager table carries only the learner's own choices", () => {
  const ext = {
    ...module01,
    tasks: [task, ...module01.tasks.filter((t) => t.kind === "write")],
    deliverable: { ...module01.deliverable, register: undefined, treat: undefined, tables: [{ from: "sort", heading: "The doors" }] },
  };
  it("builds one row per item: its sheet wording, then the short wording of each choice", () => {
    const sheet = buildOnePager(ext, { sort: right() });
    expect(sheet.rows).toEqual([]);
    expect(sheet.tables).toEqual([{
      heading: "The doors",
      columns: ["Door", "What it is", "What to do"],
      rows: [["Port 443", "Web", "Keep"], ["Port 25", "Mail", "Close"], ["Port 3389", "Remote control", "VPN only"]],
    }]);
  });
  it("prints the accepted alternative the learner chose, and leaves a blank choice blank", () => {
    const a = right();
    a.c.act = "close";
    a.b.what = null;
    const rows = buildOnePager(ext, { sort: a }).tables[0].rows;
    expect(rows[2]).toEqual(["Port 3389", "Remote control", "Close"]);
    expect(rows[1]).toEqual(["Port 25", "", "Close"]);
  });
});
