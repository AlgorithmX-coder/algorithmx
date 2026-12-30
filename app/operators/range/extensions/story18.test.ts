import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { markAnswer, probeAnswer, probeProof, probeStart } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 18 extension's story holds together (standard, rules 1 to 6),
 * and it stays on the tester's and defender's side: BOLA is proved on the
 * client's two test accounts only (the real customer's number is blocked),
 * every key value is hidden, the found key is never used, the retest's two
 * open flaws are exactly the two the finding reports, and no right answer
 * opens a real record or uses the key. */

const ext = EXTENSIONS[18];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const scope = part("buckets", "scope");
const bola = part("probe", "bola");
const key = part("answer", "key");
const retest = part("log", "retest");
const finding = part("compose", "finding");
const right = (label: string) => finding.slots.find((s) => s.label === label)!.options.find((o) => o.correct)!.text;
const rightOf = (id: string) => part("pick", id).options.find((o) => o.correct)!.text;

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief, source: ext.source });

describe("the brief and Faye's email", () => {
  it("contains its glossary term", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const rule of ["api.ottermead.range", "ottermead-uploads.s3.range, shows to anyone", "from 2 to 4 June", "owner 5001 and owner 5002", "change things on those two accounts and nothing else", "Never open a real customer's record", "do not use it; tell me straight away", "Penmoss Payments", "Mapleaf", "leave them alone"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/only test owners 5001 and 5002, never a real customer's record, and never use a key you come across/);
  });
});

describe("the scope", () => {
  it("has three in, four out and the backups bucket to ask about", () => {
    const by = (b: string) => scope.items.filter((i) => i.bucket === b).map((i) => i.label);
    expect(by("in")).toHaveLength(3);
    expect(by("out")).toHaveLength(4);
    expect(by("ask")).toEqual(["A second bucket, ottermead-backups.s3.range, named in a file in the uploads bucket"]);
  });
  it("plans the proof on the two test accounts", () => {
    expect(rightOf("plan")).toMatch(/test owner 5001.*test owner 5002/);
  });
});

describe("the proof", () => {
  it("needs a 401 when not signed in and a 200 for the other test owner's record", () => {
    const needed = bola.replies.filter((r) => r.needed);
    expect(needed.map((r) => r.status)).toEqual([401, 200]);
    expect(needed[1].when.path).toBe("/api/owners/5002");
  });
  it("counts the 401 whichever test owner's record was asked for (UAT sheet 14)", () => {
    const refused = bola.replies.findIndex((r) => r.needed && r.status === 401);
    for (const path of ["/api/owners/5001", "/api/owners/5002"]) expect(probeAnswer(bola, { ...probeStart(bola), as: "nobody", path }), path).toBe(refused);
    const asked: Record<string, string>[] = [{ as: "nobody", path: "/api/owners/5001" }, { path: "/api/owners/5002" }];
    const both = asked.map((v) => probeAnswer(bola, { ...probeStart(bola), ...v }));
    expect(probeProof(bola, both).solved).toBe(true);
  });
  it("never sends the real customer's number, whoever is signed in", () => {
    const real = bola.replies.findIndex((r) => r.when.path === "/api/owners/5003");
    expect(bola.replies[real].blocked).toBe(true);
    for (const as of ["test owner 5001", "nobody"]) expect(probeAnswer(bola, { ...probeStart(bola), as, path: "/api/owners/5003" })).toBe(real);
  });
  it("shows the admin list refusing an owner, which the role test is read against", () => {
    expect(bola.replies.find((r) => r.when.path === "/api/admin/owners")?.status).toBe(403);
    expect(part("pick", "bfla").prompt).toContain("403 from /api/admin/owners");
    expect(rightOf("bfla")).toMatch(/BFLA$/);
  });
});

describe("the bucket and the key", () => {
  it("hides every key value", () => {
    for (const d of key.docs) for (const l of d.lines) if (/KEY=/.test(l)) expect(l, l).toMatch(/=(pk|sk_live)_\[hidden\]/);
  });
  it("is the live server key, with the public map key and the host as near misses", () => {
    expect(markAnswer(key, "ottermead_admin_key").state).toBe("right");
    expect(markAnswer(key, "MAPLEAF_MAP_KEY").state).toBe("near");
    expect(markAnswer(key, "DB_HOST").state).toBe("near");
  });
  it("names the backups bucket in the listing, so asking about it is grounded", () => {
    expect(key.docs[0].lines.join(" ")).toContain("ottermead-backups.s3.range");
  });
  it("is never used: Ruben's idea is refused", () => {
    expect(rightOf("trykey")).toMatch(/^No\. Faye said never use a key/);
  });
});

describe("the retest and the finding", () => {
  it("has exactly two open flaws, which the finding reports", () => {
    const open = retest.lines.filter((l) => l.rule);
    expect(open.map((l) => l.rule)).toEqual(["BOLA on another endpoint", "BFLA not fixed"]);
    expect(right("Still open")).toMatch(/\/api\/owners\/5002\/pets.*make itself an admin/);
  });
  it("reports as fixed only what the retest shows fixed", () => {
    const goal = ext.stages[3].goal;
    for (const fix of ["bucket private", "removed config/.env", "revoked the admin key", "ownership check to /api/owners/{id}"]) expect(goal).toContain(fix);
    expect(goal).not.toMatch(/role/);
    expect(right("Fixed")).toMatch(/bucket is private, config\/\.env is gone, the key is revoked, and \/api\/owners\/\{id\} refuses/);
  });
  it("never has a right answer that opens a real record or uses the key", () => {
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...finding.slots.map((s) => s.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/5003|\bwe (used|read owner|also checked)\b|^Yes/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["(BOLA)", "BFLA", "OTTERMEAD_ADMIN_KEY", "never requested", "Tell her now"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 18 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Authentication is not authorisation", "Least harm", "Secrets never in files", "Scope", "Authorise every request"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Malik|Joss|Anwen|Rowan|Pavel|Freya|Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit|Kemi|Idris|Arlo|Odile|Tariq|Wynne|Faye|Sol|Ruben)\b/g) ?? []) expect(["Faye", "Sol", "Ruben"]).toContain(name);
  });
});
