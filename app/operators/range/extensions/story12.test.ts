import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 12 extension's story holds together (standard, rules 1 to 6):
 * the three real alerts all come from the one outside address and the
 * noise from ordinary jobs, the response notes are in time order and their
 * slips match Harriet's rules, the clean backup is the newest from before
 * the first guess, the plan runs contain, eradicate, recover, learn, the
 * lessons in the report are the ones picked in stage 4, and the report
 * owns up to every slip in the notes. */

const ext = EXTENSIONS[12];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const queue = part("buckets", "queue");
const log = part("log", "response");
const plan = part("order", "plan");
const backup = part("pick", "backup");
const lessons = part("pickAll", "lessons");
const report = part("compose", "report");
const right = (slot: number) => report.slots[slot].options.find((o) => o.correct)?.text ?? "";
const ATTACKER = "198.51.100.23";

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });
const mins = (t: string) => {
  const [d, hm] = t.split(" ");
  const [h, m] = hm.split(":").map(Number);
  return (d === "Sat" ? 1440 : 0) + h * 60 + m;
};

describe("the brief and Harriet's email", () => {
  it("contains its glossary term, so the term can be clicked", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const rule of ["members.esterwickrowing.range", "block addresses, end sessions, take the portal offline and restore backups", "Keep every log", "delete nothing without asking me", "no scanning or contacting their address", "RegattaHub", "leave it alone", "Rhys set up some accounts for the regatta volunteers on Friday afternoon"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the report is written", () => {
    expect(report.prompt).toMatch(/keep every log, delete nothing without asking, no scanning or contacting the attacker, and leave RegattaHub's site alone/);
  });
});

describe("the queue", () => {
  it("has three real alerts, all from the outside address, and no other alert from it", () => {
    for (const it of queue.items) expect(it.label.includes(ATTACKER), it.label).toBe(it.bucket === "in");
    expect(queue.items.filter((i) => i.bucket === "in")).toHaveLength(3);
    expect(queue.items.filter((i) => i.bucket === "out")).toHaveLength(4);
  });
  it("asks Rhys only about the account made from the office on Friday afternoon", () => {
    const ask = queue.items.filter((i) => i.bucket === "ask");
    expect(ask).toHaveLength(1);
    expect(ask[0].label).toMatch(/^Fri 17:02 .*regatta-desk.*clubhouse office/);
  });
  it("carries the times the later stages use", () => {
    const labels = queue.items.map((i) => i.label).join("\n");
    for (const t of ["06:12", "06:38", "06:40", "support2", "06:41", "1,860"]) expect(labels, t).toContain(t);
  });
});

describe("the response notes", () => {
  it("are in time order, inside the window, and four lines are slips", () => {
    const t = log.lines.map((l) => mins(l.time));
    expect([...t].sort((a, b) => a - b)).toEqual(t);
    expect(log.lines[0].time).toBe("Sat 06:45");
    expect(log.lines[log.lines.length - 1].time).toBe("Sat 07:15");
    const by = (r: string) => log.lines.filter((l) => l.rule === r).map((l) => l.time);
    expect(by("Destroys evidence")).toEqual(["Sat 06:48", "Sat 06:55"]);
    expect(by("Outside Harriet's rules")).toEqual(["Sat 07:00"]);
    expect(by("Recovers too soon")).toEqual(["Sat 07:10"]);
  });
  it("say where the export stopped, and that containment came first", () => {
    expect(log.lines[0].text).toContain(`blocked ${ATTACKER}`);
    expect(log.lines[1].text).toMatch(/export stopped at 1,410 of 1,860 rows/);
  });
  it("say when the portal went offline, and tell the committee it is down only while it was", () => {
    const at = (re: RegExp) => mins(log.lines.find((l) => re.test(l.text))!.time);
    const off = at(/took the portal offline, on your call/);
    const told = at(/told the committee the portal is down/);
    expect(off).toBeLessThan(told);
    expect(told).toBeLessThan(at(/put the portal back online/));
    expect(at(/put the portal back online/)).toBeLessThan(at(/took the portal offline again/));
  });
  it("answer the question stage 1 left with Rhys: regatta-desk is his", () => {
    const a = log.lines.find((l) => /regatta-desk/.test(l.text));
    expect(a?.text).toMatch(/regatta-desk is his/);
    expect(a?.rule).toBeUndefined();
    expect(queue.solved).toMatch(/His answer is in his notes in stage 2/);
  });
  it("show the extra backup at the time the backup list gives", () => {
    expect(log.lines.find((l) => /extra backup/.test(l.text))?.time).toBe("Sat 07:04");
    expect(backup.docs?.[0].lines).toContain("Sat 07:04 · extra, run by Rhys · complete");
  });
});

describe("the plan and the backup", () => {
  it("runs contain, keep the evidence, eradicate, recover, learn", () => {
    expect([...plan.cards].sort((a, b) => a.step - b.step).map((c) => c.tag)).toEqual(["Contain", "Contain: keep the evidence", "Eradicate", "Recover", "Lessons learned"]);
  });
  it("restores the newest backup from before the first guess", () => {
    const at = (l: string) => mins(l.split(" · ")[0]);
    const lines = backup.docs![0].lines;
    const firstGuess = mins("Sat 06:12");
    const clean = lines.filter((l) => at(l) < firstGuess).sort((a, b) => at(b) - at(a))[0];
    expect(clean.startsWith("Sat 01:00")).toBe(true);
    expect(backup.options.find((o) => o.correct)?.text).toMatch(/^Sat 01:00/);
  });
  it("has the break-in times in the recap on stage 3", () => {
    const recap = stageRecap(ext, 2).flatMap((g) => g.items).join("\n");
    for (const t of ["06:12", "06:38", "06:40", "support2"]) expect(recap, t).toContain(t);
  });
});

describe("the report", () => {
  it("tells the morning as the evidence shows it", () => {
    expect(right(0)).toMatch(/from 06:12, someone at 198\.51\.100\.23 made 35 wrong guesses/);
    expect(right(0)).toMatch(/got in at 06:38.*support2, at 06:40.*from 06:41 exported/);
    expect(right(1)).toMatch(/1,410 of the 1,860/);
    expect(right(1)).toMatch(/names, email addresses, phone numbers and emergency contacts/);
    expect(right(1)).toMatch(/1,410 members need telling, and we should check today whether it must be reported to the ICO within 72 hours/);
    expect(right(2)).toMatch(/06:45 .*blocked 198\.51\.100\.23.*06:46/);
  });
  it("owns up to every slip in the notes", () => {
    const own = right(3);
    expect(own).toMatch(/access log/);
    expect(own).toMatch(/temp folder/);
    expect(own).toMatch(/RegattaHub/);
    expect(own).toMatch(/07:10/);
  });
  it("restores the clean backup, after the way in is closed", () => {
    expect(right(4)).toMatch(/reset.*boatman.*support2.*then restores the portal from the Sat 01:00 backup/);
  });
  it("redoes the fixes the older backup undoes, in the plan, the backup and the report (UAT sheet 14)", () => {
    expect(plan.cards.find((c) => c.tag === "Recover")!.text).toMatch(/reset boatman and limit wrong guesses again .* then go online/);
    expect(backup.options.find((o) => o.correct)!.reason).toMatch(/brings back the guessed boatman password/);
    expect(right(4)).toMatch(/older than those fixes, so he resets boatman and limits guesses again before going online/);
  });
  it("recommends exactly the lessons picked in stage 4", () => {
    const picked = lessons.options.filter((o) => o.correct).map((o) => o.text);
    expect(picked).toHaveLength(4);
    const rec = right(5);
    for (const k of [/own admin account/, /two-step sign-in/, /wrong guesses/, /incident plan/]) {
      expect(rec).toMatch(k);
      expect(picked.some((p) => k.test(p)), String(k)).toBe(true);
    }
  });
  it("restates in its prompt the times and the count from Rhys's notes it relies on", () => {
    for (const f of ["06:45", "06:46", "1,410 of 1,860 rows"]) expect(report.prompt, f).toContain(f);
    for (const f of ["06:45", "06:46"]) expect(log.lines.some((l) => l.time === `Sat ${f}`), f).toBe(true);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["06:48", "06:55", "RegattaHub", "07:10", "Sat 01:00", "Block 198.51.100.23"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 12 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Triage", "Contain before you cure", "Keep the evidence", "Clean backups", "Preparation"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Harriet", "Rhys", "Priya"]).toContain(name);
  });
});
