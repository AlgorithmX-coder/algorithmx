import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 16 extension's story holds together (standard, rules 1 to 6),
 * and it stays on the tester's side after the break-in: Idris's notes hold
 * the module's four steps in order and stop at proof (the password
 * redacted, the export stopped at a count), Larchmail is refused, the chain
 * stays Critical, the report runs in the module's section order, the fixes
 * in the note are the ones picked, the note is private and keeps no access,
 * and the finding closes only after a retest. */

const ext = EXTENSIONS[16];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const chain = part("log", "chain");
const ladder = part("order", "ladder");
const sections = part("order", "sections");
const fixes = part("pickAll", "fixes");
const cover = part("compose", "cover");
const right = (label: string) => cover.slots.find((s) => s.label === label)!.options.find((o) => o.correct)!.text;
const rightOf = (id: string) => part("pick", id).options.find((o) => o.correct)!.text;

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief, source: ext.source });

describe("the brief and Kemi's email", () => {
  it("contains its glossary term", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const rule of ["www.hollowmere.range", "www.hollowmere.range/admin", "from 3 to 5 March", "test member account", "never a real member's", "stop at proof", "change or delete nothing", "take no members' details; a count is enough", "Larchmail, which is not ours", "Send the report to me only", "debrief on 12 March"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the note is written", () => {
    expect(cover.prompt).toMatch(/send the report to her only, change or delete nothing, take no members' details, leave Larchmail alone, and the debrief is on 12 March/);
  });
});

describe("Idris's notes", () => {
  it("are in time order and hold the module's four steps in order, one each", () => {
    const t = chain.lines.map((l) => l.time);
    expect([...t].sort()).toEqual(t);
    expect(chain.lines.filter((l) => l.rule).map((l) => l.rule)).toEqual(["Recon", "Loot", "Break in", "Impact"]);
    expect(chain.lines).toHaveLength(9);
  });
  it("stop at proof: the file named, the password redacted, the export not taken", () => {
    const by = (r: string) => chain.lines.find((l) => l.rule === r)!.text;
    expect(by("Recon")).toContain("/old-site/settings.bak");
    expect(by("Loot")).toMatch(/redacted in this copy.*read that one line and closed the file/);
    expect(by("Break in")).toContain("the password from settings.bak");
    expect(by("Impact")).toMatch(/1,048 members' contact details · Idris stopped at the count and downloaded nothing/);
  });
  it("show the admin refusing a wrong password", () => {
    expect(chain.lines.some((l) => !l.rule && /wrong password.*401 refused/.test(l.text))).toBe(true);
  });
});

describe("the scoring", () => {
  it("runs Critical, High, Medium, Low, with the chain on top", () => {
    const sorted = [...ladder.cards].sort((a, b) => a.step - b.step);
    expect(sorted.map((c) => c.tag)).toEqual(["Critical", "High", "Medium", "Low"]);
    expect(sorted[0].text).toMatch(/^The chain/);
    expect(sorted[1].text).toContain("test member account");
  });
  it("says only the chain comes from the notes, which never mention the others (UAT sheet 14)", () => {
    const notes = chain.lines.map((l) => l.text).join(" ");
    expect(notes).not.toMatch(/footer|lesson booking|reset link/i);
    expect(ladder.prompt).toMatch(/the chain you rebuilt from his notes, and the others he reported separately/);
    expect(ladder.prompt).not.toMatch(/findings from Idris's notes/);
  });
  it("keeps the chain Critical when Kemi asks for High", () => {
    expect(rightOf("soften")).toMatch(/^Keep it Critical/);
  });
});

describe("the report", () => {
  it("runs in the module's section order", () => {
    expect([...sections.cards].sort((a, b) => a.step - b.step).map((c) => c.tag)).toEqual(["Title", "Location", "Severity", "Impact", "Steps to reproduce", "Remediation"]);
  });
  it("puts exactly the fixes picked into the note", () => {
    const picked = fixes.options.filter((o) => o.correct).map((o) => o.text);
    expect(picked).toHaveLength(4);
    for (const k of [/settings\.bak/, /sitemap\.xml/, /admin password/, /two-step sign-in/]) {
      expect(right("The fix")).toMatch(k);
      expect(picked.some((p) => k.test(p)), String(k)).toBe(true);
    }
  });
});

describe("the note and the close", () => {
  it("is private, tells the chain and how far the team went, and keeps no access", () => {
    expect(right("Who it goes to")).toMatch(/to you only, as you asked/);
    expect(right("The findings")).toMatch(/Critical: sitemap\.xml named settings\.bak.*1,048 members' contact details/);
    expect(right("How far we went")).toMatch(/stopped at the count\. Nothing was changed or taken/);
    expect(right("Our access")).toMatch(/We keep no access/);
    expect(right("Next steps")).toMatch(/debrief on 12 March.*retest before closing/);
  });
  it("covers every finding from stage 2, in the order the learner scored them", () => {
    const note = right("The findings");
    const at = [...ladder.cards].sort((a, b) => a.step - b.step).map((c) => note.indexOf(`${c.tag}: `));
    expect(at.every((x, i) => x >= 0 && (i === 0 || x > at[i - 1]))).toBe(true);
    for (const k of [/lesson bookings/, /reset links never expire/, /footer.*exact version/]) expect(note).toMatch(k);
    expect(cover.subject).toMatch(/four findings, one of them Critical/);
  });
  it("closes the finding only after a retest", () => {
    expect(rightOf("close")).toMatch(/^Not yet\. We will retest/);
  });
  it("refuses Larchmail, and no right answer tries it, keeps access or takes data", () => {
    expect(rightOf("larchmail")).toMatch(/^No\. Larchmail/);
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...cover.slots.map((s) => s.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/\bwe (also tried|downloaded|have kept)\b|^(Go ahead|Try it|Yes)/i);
  });
  it("has the facts the note needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["/old-site/settings.bak", "1,048 members' contact details", "Keep it Critical", "Delete settings.bak", "Turn on two-step sign-in", "Larchmail"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 16 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Tell the chain in order", "Honest severity", "A fix to act on", "Scope", "Retest before closing"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Malik|Joss|Anwen|Rowan|Pavel|Freya|Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit|Kemi|Idris|Arlo)\b/g) ?? []) expect(["Kemi", "Idris", "Arlo"]).toContain(name);
  });
});
