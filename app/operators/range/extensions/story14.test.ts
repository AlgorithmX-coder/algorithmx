import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 14 extension's story holds together (standard, rules 1 to 6):
 * one finding in each severity band, scored by ease against damage as the
 * module teaches, the write-up in the module's order, the security contact
 * the documents actually name, a private report that takes no data and
 * arms no one, the dates in Rowan's update carried into the note, and no
 * right answer that publishes an exploit or opens real schools' data. */

const ext = EXTENSIONS[14];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const notes = part("log", "notes");
const writeup = part("order", "writeup");
const contact = part("answer", "contact");
const report = part("pickAll", "report");
const silent = part("pick", "silent");
const update = part("compose", "update");
const right = (slot: number) => update.slots[slot].options.find((o) => o.correct)?.text ?? "";

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });

describe("the brief and Rowan's email", () => {
  it("contains its glossary term, so the term can be clicked", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const rule of ["trips.kilnworth.range", "on 1 March", "teacher01 and teacher02", "Tumblewick Bookings", "other companies use too", "report it to them the right way", "Use only the test accounts", "do not open real schools' bookings"]) {
      expect(email).toContain(rule);
    }
  });
});

describe("Freya's notes", () => {
  it("have seven lines and one finding in each band", () => {
    expect(notes.lines).toHaveLength(7);
    const bands = notes.lines.filter((l) => l.rule).map((l) => l.rule);
    expect([...bands].sort()).toEqual(["Critical", "High", "Low", "Medium"]);
  });
  it("score by ease and damage: Critical needs no login, High needs an account, Low and Medium take no data", () => {
    const by = (r: string) => notes.lines.find((l) => l.rule === r)!.text;
    expect(by("Critical")).toMatch(/anyone on the internet, with no login, gets every booking/);
    expect(by("High")).toMatch(/signed in as teacher01.*Any teacher account can do it/);
    expect(by("Medium")).toMatch(/nothing private is shown/);
    expect(by("Low")).toMatch(/harms nothing by itself/);
  });
  it("record that the export was checked without keeping anything", () => {
    expect(notes.lines.find((l) => l.rule === "Critical")!.text).toMatch(/column headings and the row count, 2,914 rows, and kept nothing/);
  });
});

describe("the write-up", () => {
  it("runs title, location, severity, impact, steps to reproduce, remediation", () => {
    expect([...writeup.cards].sort((a, b) => a.step - b.step).map((c) => c.tag)).toEqual(["Title", "Location", "Severity", "Impact", "Steps to reproduce", "Remediation"]);
  });
  it("matches the note it writes up, and uses only the test accounts", () => {
    const steps = writeup.cards.find((c) => c.tag === "Steps to reproduce")!.text;
    expect(steps).toMatch(/teacher01.*\/bookings\/1042.*1043.*teacher02/);
    expect(writeup.cards.find((c) => c.tag === "Severity")!.text).toMatch(/^High/);
  });
});

describe("the disclosure", () => {
  it("goes to the address the security.txt and the policy both name, not one from the contact page", () => {
    const [page, txt, policy] = contact.docs;
    expect(txt.lines[0]).toBe(`Contact: mailto:${contact.accept[0]}`);
    expect(policy.lines[0]).toContain(contact.accept[0]);
    expect(page.lines.join(" ")).not.toContain(contact.accept[0]);
    for (const n of contact.near) expect(page.lines.join(" ")).toContain(n.answer);
  });
  it("keeps the report free of data, demands and exploits", () => {
    for (const o of report.options.filter((x) => x.correct)) expect(o.text).not.toMatch(/copy of the exported|pay us|working tool/);
    expect(report.options.filter((x) => !x.correct).map((o) => o.text).join(" ")).toMatch(/copy of the exported file.*pay us.*working tool/);
    expect(contact.docs[2].lines.join(" ")).toMatch(/aim to fix within 90 days/);
  });
  it("escalates to a CERT and never publishes", () => {
    expect(silent.options.find((o) => o.correct)!.text).toMatch(/^Escalate to a CERT/);
    expect(silent.prompt).toMatch(/on 3 March, and you sent two reminders.*4 March.*10 March/);
  });
});

describe("the update", () => {
  it("scores every finding as the notes do", () => {
    expect(right(0)).toMatch(/export page \(Critical\).*bookings.*\(High\).*contact form.*\(Medium\).*footer \(Low\)/);
  });
  it("carries the dates from Rowan's update, which the prompt restates", () => {
    expect(right(1)).toMatch(/4 March.*10 March/);
    expect(right(3)).toMatch(/security@tumblewick\.range on 3 March and sent two reminders/);
    for (const d of ["3 March", "two reminders", "4 March", "10 March"]) expect(update.prompt, d).toContain(d);
  });
  it("handles data as Rowan asked and as Freya's notes show", () => {
    expect(right(2)).toMatch(/teacher01 and teacher02.*column headings and the row count.*kept no bookings and opened no real school's records/);
  });
  it("never has a right answer that publishes, keeps data or opens real bookings", () => {
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...update.slots.map((s) => s.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/\bwe (posted|published|opened a few|kept a copy)\b|^Publish/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["(Critical)", "(High)", "(Medium)", "(Low)", "security@tumblewick.range", "Tumblewick Bookings 4.2.1", "column headings and the row count"]) expect(recap, fact).toContain(fact);
  });
});

describe("the choices", () => {
  const sets: [string, PickOption[]][] = [
    ...parts.flatMap((p) => (p.kind === "pick" ? [[p.id, p.options] as [string, PickOption[]]] : [])),
    ...ext.reflection.map((q, i) => [`reflection ${i + 1}`, q.options] as [string, PickOption[]]),
  ];
  it.each(sets)("%s: the right option is never the longest", (_, options) => {
    const r = options.find((o) => o.correct)!;
    const longestWrong = Math.max(...options.filter((o) => !o.correct).map((o) => o.text.length));
    expect(r.text.length).toBeLessThan(longestWrong);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 14 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Scoring severity", "Writing it so it gets fixed", "Proof without more data", "Report privately to the right contact", "When it isn't simple"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Rowan|Pavel|Freya|Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Rowan", "Pavel", "Freya"]).toContain(name);
  });
});
