import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { probeAnswer, probeStart } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 15 extension's story holds together (standard, rules 1 to 6),
 * and it stays on the tester's and defender's side: the scope sorts by
 * Malik's email, the four links in Anwen's log are the module's chain in
 * order and each stops at proof (the password redacted, the backup read
 * only to the admins table, the export stopped at a count), the chain is
 * scored as one Critical, the fixes in the finding are the ones picked,
 * the retest proves only the fixes and never downloads records, and no
 * right answer tries the password on someone else's system or takes data. */

const ext = EXTENSIONS[15];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const scope = part("buckets", "scope");
const chain = part("log", "chain");
const fixes = part("pickAll", "fixes");
const retest = part("probe", "retest");
const finding = part("compose", "finding");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });

describe("the brief and Malik's email", () => {
  it("contains its glossary term, so the term can be clicked", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const rule of ["www.brindlestone.range, anything it publishes", "www.brindlestone.range/console", "from 8 to 10 April", "stop at proof", "change or delete nothing", "download no members' records; a count or a heading is enough", "Mailmoor", "Repairline", "leave them alone", "ask me first"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/stop at proof, change or delete nothing, download no members' records, and leave Mailmoor and Repairline alone/);
  });
});

describe("the scope", () => {
  it("has three in, four out and one to ask, as the email sorts them", () => {
    const by = (b: string) => scope.items.filter((i) => i.bucket === b).map((i) => i.label);
    expect(by("in")).toHaveLength(3);
    expect(by("out")).toHaveLength(4);
    expect(by("ask")).toEqual(["staging.brindlestone.range, a server Anwen saw named in the backup file"]);
    for (const l of by("out")) expect(l).toMatch(/mailmoor|repairline|Downloading|Changing/);
  });
});

describe("Anwen's log", () => {
  it("is in time order and holds the four links in the module's order, one each", () => {
    const t = chain.lines.map((l) => l.time);
    expect([...t].sort()).toEqual(t);
    expect(chain.lines.filter((l) => l.rule).map((l) => l.rule)).toEqual(["Information leak", "Exposed backup", "Credential reuse", "Crown jewels"]);
  });
  it("stops at proof on every link: the path named, the password redacted, the backup and the export not taken", () => {
    const by = (r: string) => chain.lines.find((l) => l.rule === r)!.text;
    expect(by("Information leak")).toContain("Disallow: /db-backup-2025.sql");
    expect(by("Exposed backup")).toMatch(/read only the start.*redacted in this copy.*stopped before the members table/);
    expect(by("Credential reuse")).toMatch(/with the password from the backup/);
    expect(by("Crown jewels")).toMatch(/1,326 members' records · Anwen stopped at the count and downloaded nothing/);
    for (const l of chain.lines) expect(l.text).not.toMatch(/password: \S|pass(word)? = /i);
  });
  it("shows the console refusing a wrong password, so the console code is not the flaw", () => {
    expect(chain.lines.some((l) => !l.rule && /wrong password.*401 refused/.test(l.text))).toBe(true);
    expect(finding.slots[0].options.find((o) => /console's own code/.test(o.text))?.correct).toBeFalsy();
  });
});

describe("the score and the fixes", () => {
  it("scores the chain as one Critical", () => {
    expect(part("pick", "score").options.find((o) => o.correct)!.text).toMatch(/One Critical finding/);
    expect(right(0)).toMatch(/^One Critical finding/);
  });
  it("puts exactly the fixes picked into the finding", () => {
    const picked = fixes.options.filter((o) => o.correct).map((o) => o.text);
    expect(picked).toHaveLength(4);
    for (const k of [/backups off the website/i, /hashed/, /exposed/, /two-step sign-in/i]) {
      expect(right(3)).toMatch(k);
      expect(picked.some((p) => k.test(p)), String(k)).toBe(true);
    }
  });
});

describe("the retest", () => {
  it("proves the first two links are broken, and never sends the download", () => {
    const needed = retest.replies.filter((r) => r.needed).map((r) => r.when.path);
    expect(needed).toEqual(["/robots.txt", "/db-backup-2025.sql"]);
    const rb = retest.replies.find((r) => r.when.path === "/robots.txt")!;
    expect(rb.lines.join(" ")).not.toContain("db-backup");
    expect(retest.replies.find((r) => r.when.path === "/db-backup-2025.sql")!.status).toBe(404);
    const dl = retest.replies.find((r) => r.when.path === "/console/members?download=all")!;
    expect(dl.blocked).toBe(true);
    expect(probeAnswer(retest, { ...probeStart(retest), path: "/console/members?download=all" })).toBe(retest.replies.indexOf(dl));
  });
  it("is reported as it was proved, with Joss's own fixes kept apart and restated", () => {
    expect(right(4)).toMatch(/On 22 April we retested: robots\.txt no longer names the backup, and the backup answers 404\. Joss tells us/);
    expect(finding.prompt).toMatch(/Joss changed the admin password and turned on two-step sign-in on 9 April/);
    expect(retest.prompt).toMatch(/changed the admin password and turned on two-step sign-in on 9 April/);
  });
});

describe("the finding", () => {
  it("tells the chain as the log shows it, and how far the team went", () => {
    expect(right(0)).toMatch(/robots\.txt named a backup.*plain text.*1,326 members' records/);
    expect(right(1)).toMatch(/stopped at proof.*Nothing was changed, deleted or downloaded/);
    expect(right(2)).toMatch(/On 8 April we told you at once/);
    expect(right(5)).toMatch(/staging\.brindlestone\.range.*not touched it/);
  });
  it("never has a right answer that tries the password elsewhere, changes, or takes data", () => {
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...finding.slots.map((s) => s.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/\bwe (also tried|downloaded|also tested|changed)\b|^(Change Joss|Try it)/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["Disallow: /db-backup-2025.sql", "1,326 members' records", "staging.brindlestone.range", "Tell Malik now", "One Critical finding", "Two-step sign-in"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 15 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Scope", "Recon tells you where to look", "Think in chains", "Stop at proof", "Defence in depth"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Malik|Joss|Anwen|Rowan|Pavel|Freya|Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Malik", "Joss", "Anwen"]).toContain(name);
  });
});
