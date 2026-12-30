import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { buildOnePager, endSentence, extensionResumeLabel, markChain, parseExtensionSave, writeNote } from "./marking";
import { rightAnswers } from "./testAnswers";
import type { ChainTask, ClassifyTask, ExtensionManifest } from "./types";

/* What UAT sheet 14 asked of the Cyber Pro extensions: the shared player's
 * wording and one-pager, then what Modules 2 to 8 now teach and hand over. */

const all = [...EXTENSIONS.values()];
const ext = (n: number) => EXTENSIONS.get(n)!;
const classify = (n: number, id: string) => ext(n).tasks.find((t) => t.id === id) as ClassifyTask;
const item = (n: number, task: string, id: string) => classify(n, task).items.find((i) => i.id === id)!;
/** Every word on a finished one-pager but the learner's own opening. */
const page = (e: ExtensionManifest) => {
  const s = buildOnePager(e, rightAnswers(e, "Opening."));
  return [...s.sections.flatMap((x) => [x.heading, ...x.lines]), ...s.tables.flatMap((t) => [t.heading, ...t.rows.flat()]), ...s.notes].join("\n");
};

describe("the shared player", () => {
  it("starts the note beside the last button with a whole instruction", () => {
    for (const e of all) {
      expect(writeNote(e, false)).toBe(`Write the ${e.module === 21 ? "cover summary" : "opening"}, then compare it with the model answer.`);
      expect(writeNote(e, true)).toBe("Now compare it with the model answer.");
    }
  });
  it("never doubles the punctuation after a task's title", () => {
    expect(endSentence("Whose job is it?")).toBe("Whose job is it?");
    expect(endSentence("Read the scan")).toBe("Read the scan.");
    for (const e of all) for (const t of e.tasks) expect(`Next: ${endSentence(t.title)}`).not.toMatch(/[.?!]{2}$/);
    const player = readFileSync("app/pro/learn/ExtensionPlayer.tsx", "utf8");
    expect(player).toContain("Next: {endSentence(ext.tasks[i + 1].title)}");
    expect(player).not.toMatch(/\.title\}\./);
  });
  it("shows an opening saved before the change", () => {
    for (const e of all) {
      const text = "An opening typed last week, in the old layout.";
      const old = { v: 1, open: 0, answers: rightAnswers(e, text), passed: e.tasks.map((t) => t.id), reflection: {} };
      const save = parseExtensionSave(e, JSON.parse(JSON.stringify(old)))!;
      expect(buildOnePager(e, save.answers).opening).toBe(text);
      expect(extensionResumeLabel(e, save)).toBeTruthy();
    }
  });
});

describe("Module 2", () => {
  it("lets one regular guest book on the Saturday in both tasks", () => {
    expect(item(2, "odd", "sat").detail).toContain("only one regular guest booked as normal");
    expect(JSON.stringify(ext(2))).not.toContain("no guest could open the booking site");
  });
  it("puts the campsite guest's login and booking right", () => {
    expect(page(ext(2))).toContain("Reset her password, put her booking right, and warn guests about certificate warnings");
  });
});

describe("Module 3", () => {
  it("says the attack on Sam has not happened, and tells the clients and checks the ICO", () => {
    const chain = ext(3).tasks.find((t) => t.kind === "chain")!;
    expect(chain.summary).toContain("Nobody but Sam has signed in to his email so far");
    expect(page(ext(3))).toMatch(/Every client .* in the leaked copy: change that password/);
    expect(page(ext(3))).toMatch(/ICO: check whether .* within 72 hours/);
  });
  it("changes the logins in passwords.xlsx as well as moving them", () => {
    expect(page(ext(3))).toContain("Change every login, move to the password manager, delete it");
  });
});

describe("Module 4", () => {
  it("puts the signing key, its fix and who is told about Jo's laptop on the page", () => {
    const p = page(ext(4));
    expect(p).toContain("The biggest risk: the key that signs our updates");
    expect(p).toContain("lock it with a long passphrase, on a PC only one person uses");
    expect(p).toContain("Report it, tell the customers, encrypt every laptop");
    expect(p).toMatch(/The ICO.*72 hours/);
  });
});

describe("Module 5", () => {
  it("has a courier section with the reporting steps, the kinds of data and Fernhill's own duty", () => {
    const s = buildOnePager(ext(5), rightAnswers(ext(5))).sections[0];
    expect(s.top).toBe(true);
    const text = s.lines.join("\n");
    expect(text).toContain("Special-category data: a note about a customer's wheelchair.");
    expect(text).toMatch(/1\. stop at the one screenshot; 2\. .*; 3\. .*; 4\. .*check whether we must tell the ICO ourselves within 72 hours; 5\. /);
  });
});

describe("Module 6", () => {
  it("carries tasks 2 and 4, and who is told, on the page", () => {
    const p = page(ext(6));
    expect(p).toContain("a second factor on the remote-access login");
    expect(p).toContain("The press release naming Talon: names out of public news.");
    expect(p).toContain("Arden Defence: its Talon drawings");
    expect(p).toContain("The NCSC: report the attack");
    expect(p).toContain("move the PCs off Windows 10");
  });
  it("gives every wrong defence its own reason", () => {
    const t = classify(6, "chain");
    const seen = new Set<string>();
    for (const i of t.items) for (const o of t.fields.find((f) => f.id === "defence")!.options) {
      if (i.accept.defence.includes(o.id)) continue;
      const note = i.notes?.defence?.[o.id];
      expect(note, `${i.id} ${o.id}`).toBeTruthy();
      expect(seen.has(note!), note).toBe(false);
      seen.add(note!);
    }
    expect(seen.size).toBe(20);
  });
});

describe("Module 7", () => {
  const drill = ext(7).tasks.find((t) => t.id === "drill") as ChainTask;
  it("takes reporting before the phone call, or after it, and nothing else", () => {
    const mark = (order: string[]) => markChain(drill, { order, pick: drill.pick.answer }).ok;
    expect(mark(["leave", "phone", "report", "warn", "thank"])).toBe(true);
    expect(mark(["leave", "report", "phone", "warn", "thank"])).toBe(true);
    expect(mark(["leave", "report", "warn", "phone", "thank"])).toBe(true);
    expect(mark(["leave", "phone", "warn", "report", "thank"])).toBe(false);
    expect(mark(["phone", "leave", "report", "warn", "thank"])).toBe(false);
  });
  it("marks the places against the right order the learner is closest to", () => {
    const r = markChain(drill, { order: ["leave", "report", "phone", "thank", "warn"], pick: drill.pick.answer });
    expect(r.positions).toEqual([true, true, true, false, false]);
  });
  it("does not give the lookalike address away before the pick", () => {
    const i = item(7, "inspect", "address");
    expect(`${i.label} ${i.detail}`).not.toMatch(/number 1|lookalike/);
    expect(i.detail).toContain("brackwellcanning.co.uk");
  });
  it("puts the Brackwell email first in the table, and its warning signs on the page", () => {
    const s = buildOnePager(ext(7), rightAnswers(ext(7)));
    expect(s.tables[0].rows[0][0]).toContain("The fake Brackwell email");
    expect(s.tables[0].rows[0]).toHaveLength(s.tables[0].columns.length);
    expect(s.sections[0].lines.join(" ")).toMatch(/warning signs: .*brackwe11canning.*file-sharing site.*new bank account.*Statement\.docm/);
  });
  it("answers a no to the signed-off idea about the sign-off, not about punishment", () => {
    const note = item(7, "test", "signoff").notes!.run!.no!;
    expect(note).toMatch(/agreed to it/);
    expect(note).not.toMatch(/punish|blame|hide/);
  });
});

describe("Module 8", () => {
  it("counts the office PCs' missed updates as a way in", () => {
    const i = item(8, "doors", "office");
    expect(i.accept).toEqual({ route: ["unpatched"], door: ["patch"] });
    expect(page(ext(8))).toContain("The office PCs: updates missed for months");
  });
  it("changes Mia's passwords, tells the customers and reports the attack", () => {
    const p = page(ext(8));
    expect(p).toMatch(/Mia: change every password/);
    expect(p).toMatch(/Customers: .*artwork.*tell them now/);
    expect(p).toMatch(/The police: report the attack.*ICO.*72 hours/);
  });
  it("keeps a learner who finished the five-door version whole", () => {
    const e = ext(8);
    const answers = rightAnswers(e, "Opening.") as Record<string, Record<string, unknown>>;
    delete answers.doors.office;
    const save = parseExtensionSave(e, { v: 1, open: 0, answers, passed: e.tasks.map((t) => t.id), reflection: {} })!;
    expect((save.answers.doors as Record<string, unknown>).office).toEqual({ route: "unpatched", door: "patch" });
    const half = parseExtensionSave(e, { v: 1, open: 0, answers, passed: [], reflection: {} })!;
    expect((save.answers.doors as object)).not.toEqual(half.answers.doors);
    expect("office" in (half.answers.doors as object)).toBe(false);
  });
});

