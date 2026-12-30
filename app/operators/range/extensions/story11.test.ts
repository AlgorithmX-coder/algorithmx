import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 11 extension's story holds together (standard, rules 1 to 6):
 * every attack line comes from the one outside address and every ordinary
 * line from the club's own, the implant's start time sits one second after
 * the upload, the timeline cards carry the times the log and process list
 * give, the indicators would not fire on an ordinary day, and the finding
 * never blames the account owner or claims more than the copies show. */

const ext = EXTENSIONS[11];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const log = part("log", "portal");
const implant = part("pick", "implant");
const iocs = part("pickAll", "iocs");
const timeline = part("order", "timeline");
const finding = part("compose", "finding");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";
const ATTACKER = "198.51.100.77";

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });

describe("the brief", () => {
  it("contains its glossary term, so the term can be clicked", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
});

describe("the scope in Ottilie's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["bookings.quarrylane.range", "At 08:12 he copied the list of running programs", "offline at 08:15", "fingerprinted each copy", "work only on those copies", "check the fingerprints before and after", "change nothing on them", "Do not touch the live portal", "do not contact or scan any address", "the portal never stores card numbers"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/Declan's fingerprinted copies only/);
    expect(finding.prompt).toMatch(/no address contacted or scanned/);
  });
});

describe("the log", () => {
  it("has ten lines: five attack lines, all from the outside address, and five from the club", () => {
    expect(log.lines).toHaveLength(10);
    for (const l of log.lines) expect(l.text.includes(ATTACKER), l.time).toBe(Boolean(l.rule));
    for (const l of log.lines.filter((x) => !x.rule)) expect(l.text, l.time).toMatch(/from 10\.8\.0\.\d+/);
    const by = (r: string) => log.lines.filter((l) => l.rule === r).map((l) => l.time);
    expect(by("Guessing")).toEqual(["Tue 02:11:40"]);
    expect(by("The way in")).toEqual(["Tue 02:13:12"]);
    expect(by("After the way in")).toEqual(["Tue 02:13:40", "Tue 02:14:05", "Tue 02:15:30"]);
  });
  it("is in time order, and Chidi's own sign-ins come from the studio desk", () => {
    const secs = log.lines.map((l) => { const [d, t] = l.time.split(" "); const [h, m, s] = t.split(":").map(Number); return (d === "Tue" ? 86400 : 0) + h * 3600 + m * 60 + s; });
    expect([...secs].sort((a, b) => a - b)).toEqual(secs);
    for (const l of log.lines.filter((x) => /c\.ndiaye · sign-in OK/.test(x.text) && !x.rule)) expect(l.text).toMatch(/10\.8\.0\.14 \(studio desk\)/);
  });
  it("ends before Declan took the server offline, and the export holds no card numbers", () => {
    expect(log.lines[log.lines.length - 1].time < "Tue 08:15").toBe(true);
    expect(log.lines.find((l) => /exported/.test(l.text))!.text).toMatch(/1,240 rows \(names, emails, phone numbers, membership type\)/);
  });
});

describe("the process list", () => {
  const rows = implant.docs![0].lines.slice(1).map((l) => l.split(" · "));
  it("has one program from /tmp, started one second after the upload; the rest started with the server", () => {
    const odd = rows.filter((r) => r[1].startsWith("/tmp/"));
    expect(odd).toEqual([["4471", "/tmp/.qs -d", "www", "Tue 02:15:31"]]);
    for (const r of rows.filter((x) => !x[1].startsWith("/tmp/"))) expect(r[3], r[1]).toMatch(/^Sun 04:00/);
    expect(log.lines.find((l) => /uploaded plugin/.test(l.text))!.time).toBe("Tue 02:15:30");
    expect(implant.options.find((o) => o.correct)!.text).toMatch(/PID 4471, \/tmp\/\.qs -d.*Tue 02:15:31/);
  });
});

describe("the indicators", () => {
  it("are the address, the file and the plugin, and nothing that fires on an ordinary day", () => {
    expect(iocs.options.filter((o) => o.correct).map((o) => o.text)).toEqual(["Any sign-in from 198.51.100.77", "A file or program at /tmp/.qs", "A plugin called qs-helper.zip"]);
    expect(iocs.docs!.map((d) => d.tag)).toEqual(["LOG", "PROCESSES"]);
  });
});

describe("the timeline", () => {
  it("carries the times the log and the process list give, in order", () => {
    const inOrder = [...timeline.cards].sort((a, b) => a.step - b.step).map((c) => c.tag.split(" · ")[0]);
    expect(inOrder).toEqual(["02:11:40", "02:13:12", "02:13:40", "02:14:05", "02:15:30", "02:15:31"]);
  });
  it("is worked out, not copied: the recap above it never lists the events or their times (UAT sheet 14)", () => {
    const groups = stageRecap(ext, 2);
    expect(groups.map((g) => g.title)).not.toContain(log.title);
    const recap = groups.flatMap((g) => g.items).join("\n");
    for (const t of ["02:11:40", "02:13:12", "02:13:40", "02:14:05", "02:15:30"]) expect(recap, t).not.toContain(t);
    for (const h of timeline.hints) expect(h).not.toMatch(/\d\d:\d\d/);
  });
  it("gives each card the clue that fixes its place", () => {
    const at = (n: number) => timeline.cards.find((c) => c.step === n)!.text;
    expect(at(1)).toMatch(/One guess works/);
    expect(at(2)).toMatch(/^Now signed in/);
    expect(at(3)).toMatch(/^From the members list/);
    expect(at(4)).toMatch(/^With the details already taken/);
  });
  it("has its times back in the recap on stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const t of ["02:11:40", "02:13:12", "02:13:40", "02:14:05", "02:15:30", "02:15:31"]) expect(recap, t).toContain(t);
  });
});

describe("the day it happened", () => {
  it("is early Tuesday, never Tuesday night: every attack line is between 02:11 and 02:16", () => {
    for (const l of log.lines.filter((x) => x.rule)) expect(l.time).toMatch(/^Tue 02:1[1-6]/);
    expect(finding.subject).toMatch(/early on Tuesday/);
    for (const t of copy) expect(t, t.slice(0, 60)).not.toMatch(/Tuesday night/i);
  });
});

describe("the finding", () => {
  it("tells the night as the copies show it, without blaming Chidi", () => {
    expect(right(0)).toMatch(/198\.51\.100\.77 guessed the password of the volunteer account c\.ndiaye after 40 tries/);
    expect(right(1)).toMatch(/points away from Chidi/);
    expect(right(1)).toMatch(/cannot say who is behind that address/);
    expect(right(2)).toMatch(/1,240 members' names, emails, phone numbers and membership types/);
    expect(right(2)).toMatch(/no card numbers/);
  });
  it("lists the same indicators, preserves before cleaning up, and keeps to the copies", () => {
    expect(right(3)).toMatch(/198\.51\.100\.77.*\/tmp\/\.qs.*qs-helper\.zip/);
    expect(right(4)).toMatch(/copied and fingerprinted, then remove them, reset c\.ndiaye's password/);
    expect(right(4)).toMatch(/Tell the 1,240 members what was taken, and check today whether it must be reported to the ICO within 72 hours/);
    expect(right(5)).toMatch(/only on Declan's fingerprinted copies/);
    expect(right(5)).toMatch(/did not touch the live portal or contact any address/);
  });
  it("never names a culprit the copies cannot support", () => {
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/gang|group|Chidi (let|did)|we (scanned|contacted|tidied)/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["40 failed sign-ins", ATTACKER, "1,240 rows", "qs-helper.zip", "/tmp/.qs", "1. Someone at 198.51.100.77", "reset c.ndiaye's password"]) expect(recap, fact).toContain(fact);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 11 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Timeline", "Indicators of compromise", "Artifacts beyond the logs", "Attribution", "Preserve the evidence"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Ottilie", "Declan", "Mira", "Chidi"]).toContain(name);
  });
});
