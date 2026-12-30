import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { buildOnePager, endSentence, extensionResumeLabel, markChain, markRegister, markTreat, notYetLine, parseExtensionSave, rankRisks, registerLine, writeNote, type RegisterAnswer, type TreatAnswer } from "./marking";
import { rightAnswer, rightAnswers } from "./testAnswers";
import type { ChainTask, ClassifyTask, ExtensionManifest, ExtensionTask, WriteTask } from "./types";

/* What UAT sheet 14 asked of the Cyber Pro extensions: the shared player's
 * wording and one-pager, then what each module now teaches and hands over. */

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


const chain = (n: number, id: string) => ext(n).tasks.find((t) => t.id === id) as ChainTask;
const model = (n: number) => (ext(n).tasks.find((t) => t.kind === "write") as WriteTask).model;

describe("Module 9", () => {
  it("checks who downloaded the old database, and whether the ICO and customers must be told", () => {
    const p = page(ext(9));
    expect(p).toMatch(/open to anyone since last spring.*logs.*who has downloaded it/);
    expect(p).toMatch(/The ICO: .*72 hours/);
    expect(p).toMatch(/customers in it: .*tell them/);
    expect(model(9)).toMatch(/who has downloaded it, and decide whether the ICO and our customers must be told/);
  });
});

describe("Module 10", () => {
  it("takes the password page before the traffic, or after it, and nothing else", () => {
    const t = chain(10, "hotspot");
    const ok = (order: string[]) => markChain(t, { order, pick: t.pick.answer }).ok;
    expect(ok(["broadcast", "join", "page", "through", "email"])).toBe(true);
    expect(ok(["broadcast", "join", "through", "page", "email"])).toBe(true);
    expect(ok(["join", "broadcast", "page", "through", "email"])).toBe(false);
    expect(ok(["broadcast", "page", "join", "through", "email"])).toBe(false);
    expect(ok(["broadcast", "join", "page", "email", "through"])).toBe(false);
  });
  it("changes the exposed passwords, wipes the second-hand laptop, and tells the clients and the ICO", () => {
    const p = page(ext(10));
    expect(p).toMatch(/Leah's email, Owen's supplier booking site and the IT company's admin password/);
    expect(p).toMatch(/second-hand laptop: wipe it/);
    expect(p).toMatch(/Every client: .*Tell them now/);
    expect(p).toMatch(/The ICO: .*72 hours/);
  });
});

describe("Module 11", () => {
  const rank = ext(11).tasks.find((t) => t.id === "rank") as Extract<ExtensionTask, { kind: "register" }>;
  const placed = (place: RegisterAnswer["place"]): RegisterAnswer => {
    const right = rightAnswer(rank) as RegisterAnswer;
    return { ...right, place: { ...right.place, ...place } };
  };
  it("never passes a grid that puts another flaw ahead of the booking plug-in", () => {
    const near = (p: { x: number; y: number }) => [-1, 0, 1].flatMap((dx) => [-1, 0, 1].map((dy) => ({ x: p.x + dx, y: p.y + dy }))).filter((q) => q.x >= 0 && q.x < 3 && q.y >= 0 && q.y < 3);
    const at = Object.fromEntries(rank.items.map((i) => [i.id, i.place]));
    let passed = 0;
    for (const r2 of near(at.r2)) for (const r3 of near(at.r3)) for (const r4 of near(at.r4)) {
      const a = placed({ r2, r3, r4 });
      const inOrder = rankRisks(rank, a).slice(0, 2).join() === "r1,r2";
      const res = markRegister(rank, a);
      expect(res.ok, JSON.stringify({ r2, r3, r4 })).toBe(inOrder);
      if (inOrder) passed++;
      else expect(Object.values(res.items).some((i) => i.reorders)).toBe(true);
    }
    // One square out still counts wherever it changes nothing.
    expect(passed).toBeGreaterThan(40);
  });
  it("explains the file server one square out, without saying which flaw comes second", () => {
    const a = placed({ r3: { x: 1, y: 2 } });
    const line = registerLine(rank, markRegister(rank, a), "r3");
    expect(line.mark).toBe("off");
    expect(line.text).toMatch(/one square out, but it changes which two flaws are fixed first/);
    expect(line.text).not.toMatch(/plug-in|second/);
    expect(notYetLine(rank, a)).toMatch(/marked above/);
    expect(registerLine(rank, markRegister(rank, placed({ r3: { x: 0, y: 1 } })), "r3").mark).toBe("near");
  });
  it("says a few attackers already had the flaw, and more learn it from the fix", () => {
    expect(chain(11, "race").steps[1].label).toBe("More attackers study the fix, and learn a flaw that only a few were using");
  });
  it("ends the quarterly wait, and puts the answer for today on the page", () => {
    const p = page(ext(11));
    expect(p).toContain("only staff's home connections can reach the remote-access box, and its logs are watched");
    expect(p).toContain("installs updates every month, not once a quarter");
    expect(model(11)).toContain("updates go on every month, not once a quarter");
  });
});

describe("Module 12", () => {
  it("teaches the 14 days Cyber Essentials allows, in the task, the model and the page", () => {
    const t = chain(12, "routine");
    expect(t.steps.find((s) => s.id === "rank")!.label).toContain("critical and high risk ones must be on within 14 days of release");
    expect(`${ext(12).tasks.find((x) => x.id === "routine")!.summary} ${t.orderLabel}`).not.toMatch(/monthly/);
    expect(page(ext(12))).toContain("critical and high risk ones within 14 days of release");
    expect(model(12)).toContain("within 14 days");
  });
  it("updates the plotter PC, patches the IT company's tool and checks the logs", () => {
    const p = page(ext(12));
    expect(p).toMatch(/plotter PC has never been updated: .*missing updates/);
    expect(p).toMatch(/remote-management tool is patched too/);
    expect(p).toMatch(/sign-in log.*remote desktop.*leaver's account/);
  });
});

describe("Module 13", () => {
  it("fills the queue by 07:00, during the shift, not before it", () => {
    const t = classify(13, "queue") as ClassifyTask & { summary: string };
    expect(t.summary).toContain("By 07:00, half an hour into your shift, six entries are in the queue");
    expect(t.summary).not.toMatch(/when your shift starts/);
  });
  it("says what the SIEM showed for the web shop, everywhere the report leans on it", () => {
    expect(item(13, "queue", "shop").why).toMatch(/nothing else at all/);
    expect(page(ext(13))).toMatch(/none of the 37 got in, and the SIEM shows that address tried nothing else/);
    expect(model(13)).toMatch(/web shop sign-ins came to nothing when I checked them/);
  });
  it("cuts the Taunton laptop off, in the steps, the question, the page and the model", () => {
    const t = chain(13, "triage");
    expect(t.steps[4].label).toMatch(/^Isolate the laptop in the EDR/);
    expect(t.pick.question).toContain("isolate the laptop");
    expect(page(ext(13))).toContain("isolated the laptop in the EDR");
    expect(model(13)).toContain("isolated a Taunton laptop");
  });
});

describe("Module 14", () => {
  it("keeps the time the data left out of tasks 1 and 2", () => {
    const early = ext(14).tasks.slice(0, 2);
    expect(JSON.stringify(early)).not.toContain("00:31");
  });
  it("takes the file server off the open internet, in the model and on the page", () => {
    expect(model(14)).toContain("take the server off the open internet");
    expect(page(ext(14))).toContain("Take the file server off the open internet today");
    expect(page(ext(14))).toContain("Change the admin password the server came with.");
  });
});

describe("Module 17", () => {
  const t = ext(17).tasks.find((x) => x.id === "treat") as Extract<ExtensionTask, { kind: "treat" }>;
  it("describes accepting a risk so that keeping its control fits", () => {
    const note = t.treatments.find((x) => x.id === "accept")!.note;
    expect(note).not.toMatch(/doing nothing/);
    expect(note).toMatch(/what keeps it small today stays in place/);
  });
  it("takes either fitting control for the accepted label PC, or both", () => {
    const base = rightAnswer(t) as TreatAnswer;
    for (const ticked of [["offline"], ["yearly"], ["offline", "yearly"]]) {
      const r4 = { treatment: "accept", ticked, tags: { offline: "preventive", yearly: "detective" } as const };
      expect(markTreat(t, { ...base, r4 }).items.r4.ok, ticked.join()).toBe(true);
    }
  });
});

describe("Module 20", () => {
  it("shows the shortlist first, and says who to hire", () => {
    const s = buildOnePager(ext(20), rightAnswers(ext(20))).sections[0];
    expect(s.top).toBe(true);
    expect(s.lines).toHaveLength(4);
    expect(s.lines[0]).toMatch(/ward nurse: hire first/);
    for (const a of ["A", "B", "C", "D"]) expect(s.lines.filter((l) => l.startsWith(`Applicant ${a},`))).toHaveLength(1);
  });
});
