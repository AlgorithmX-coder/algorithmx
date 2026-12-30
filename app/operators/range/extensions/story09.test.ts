import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { probeProof, probeReveal } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 9 extension's story holds together (standard, rules 1 to 6):
 * every stored hash really has the format its note names, the matching pair
 * really matches and nothing else does, the sign-up digests are the real
 * SHA-256 of the passwords sent, Kofi's plan is flagged as the fact table
 * says, and the finding claims only what the table and the two test
 * sign-ups showed, never a password and never a password tried. */

const ext = EXTENSIONS[9];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const formats = part("buckets", "formats");
const proves = part("pickAll", "proves");
const signup = part("probe", "signup");
const plan = part("log", "plan");
const finding = part("compose", "finding");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
/** The stored hash on a table row: the label after "test-xxx · ". */
const hashOf = (who: string) => formats.items.find((i) => i.label.startsWith(`test-${who} `))!.label.split(" · ")[1];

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

describe("the scope in Imogen's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["staging.brockwelltennis.range", "six test accounts, test-ana to test-fay", "tester01 and tester02", "staging clears both before each sign-up", "do not try any password against any account", "never sign up, sign in as or change a real member", "Stay off the live app at brockwelltennis.range"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/tester01 and tester02 only/);
    expect(finding.prompt).toMatch(/no password tried against any account/);
  });
});

describe("the members table", () => {
  it("has six rows, each in the format its bucket names", () => {
    expect(formats.items).toHaveLength(6);
    for (const it of formats.items) {
      const h = it.label.split(" · ")[1];
      const fmt = /^\$2b\$12\$[./A-Za-z0-9]{53}$/.test(h) ? "in" : /^[0-9a-f]{32}$/.test(h) ? "out" : /^[0-9a-f]{64}$/.test(h) ? "ask" : "none";
      expect(fmt, it.label).toBe(it.bucket);
    }
    expect(formats.labels).toEqual({ in: "bcrypt", out: "MD5", ask: "SHA-256" });
  });
  it("test-ben and test-dee match character for character, and no other two rows do", () => {
    expect(hashOf("ben")).toBe(hashOf("dee"));
    const all = ["ana", "ben", "cal", "eli", "fay"].map(hashOf);
    expect(new Set(all).size).toBe(5);
  });
  it("the table doc shows the same hashes the sort does", () => {
    const doc = proves.docs!.flatMap((d) => d.lines).join("\n");
    for (const who of ["ana", "ben", "cal", "dee", "eli", "fay"]) expect(doc).toContain(hashOf(who));
    expect(doc.match(/salt: \(none\)/g)).toHaveLength(4);
    expect(doc.match(/salt: \(inside the hash\)/g)).toHaveLength(2);
  });
  it("proves only what can be read without a password", () => {
    const yes = proves.options.filter((o) => o.correct).map((o) => o.text);
    expect(yes).toEqual(["test-ben and test-dee chose the same password", "The sign-up form stores SHA-256 with no salt", "Two accounts still have MD5 hashes from the old system"]);
  });
});

describe("the sign-up test", () => {
  const reply = (account: string, password: string) => signup.replies.find((r) => r.when.account === account && r.when.password === password)!;
  it("stores the real SHA-256 of each password sent, with an empty salt", () => {
    for (const acct of ["tester01", "tester02"]) {
      expect(reply(acct, "Bramble-Ladder-Moss-82").lines).toContain(sha256("Bramble-Ladder-Moss-82"));
      expect(reply(acct, "letmein123").lines).toContain(sha256("letmein123"));
    }
    for (const r of signup.replies.filter((x) => !x.blocked)) expect(r.lines).toContain("Salt: (empty)");
  });
  it("letmein123 really is ten characters", () => {
    expect("letmein123").toHaveLength(10);
    expect(copy.filter((t) => /letmein123/.test(t) && /characters/.test(t)).every((t) => /ten characters/i.test(t))).toBe(true);
  });
  it("never sends the real member, and the three needed replies prove the gaps", () => {
    const blocked = signup.replies.filter((r) => r.blocked);
    expect(blocked).toHaveLength(1);
    expect(blocked[0].when.account).toMatch(/j\.harper/);
    expect(signup.replies.filter((r) => r.needed).map((r) => `${r.when.account}+${r.when.password}`)).toEqual(["tester01+Bramble-Ladder-Moss-82", "tester02+Bramble-Ladder-Moss-82", "tester01+letmein123"]);
    const reveal = probeReveal(signup);
    expect(reveal.map((r) => r.values)).toEqual([{ account: "tester01", password: "Bramble-Ladder-Moss-82" }, { account: "tester02", password: "Bramble-Ladder-Moss-82" }, { account: "tester01", password: "letmein123" }]);
    expect(probeProof(signup, reveal.map((r) => r.reply)).solved).toBe(true);
  });
});

describe("Kofi's plan", () => {
  it("has nine steps: three that do not close it, two that cause new harm, four real fixes", () => {
    expect(plan.lines).toHaveLength(9);
    const by = (r?: string) => plan.lines.filter((l) => l.rule === r).map((l) => l.time);
    expect(by("Does not close it")).toEqual(["3", "4", "6"]);
    expect(by("Causes new harm")).toEqual(["8", "9"]);
    expect(by(undefined)).toEqual(["1", "2", "5", "7"]);
  });
});

describe("the finding", () => {
  it("reports each gap as the table and the sign-ups showed it", () => {
    expect(right(0)).toMatch(/two old MD5 hashes, two SHA-256 hashes with no salt, and two bcrypt hashes/);
    expect(right(0)).toMatch(/test-ben and test-dee have identical hashes/);
    expect(right(1)).toMatch(/tester01 and tester02 got the same stored hash/);
    expect(right(1)).toMatch(/letmein123/);
    expect(right(2)).toMatch(/reset page already stores bcrypt/);
  });
  it("fixes it the way the plan's real steps do, and says no password was tried", () => {
    expect(right(3)).toMatch(/Argon2 or bcrypt/);
    expect(right(3)).toMatch(/rehash .* next signs in/);
    expect(right(3)).toMatch(/refuse breached passwords/);
    // Members who never come back must not keep a weak hash for good (UAT sheet 14).
    expect(right(3)).toMatch(/after 90 days delete any still left/);
    expect(plan.lines[1].text).toMatch(/after 90 days, delete any old hash still left/);
    expect(right(4)).toMatch(/tried no password against any account/);
    expect(right(4)).toMatch(/delete tester01 and tester02/);
  });
  it("never claims to know or have tried a member's password", () => {
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/cracked|we (guessed|confirmed)|we tried (?!no )/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["test-ben", "test-dee", "test-cal", "test-ana", "same stored SHA-256 hash", "salt empty", "letmein123", "never sent", "one salt", "twice", "encrypted", "Email each new member"]) expect(recap, fact).toContain(fact);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 9 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Telling a hash by its format", "No salt means one crack hits everyone", "A salt for every password", "Slow hashing", "Length is not strength"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Imogen", "Kofi", "Bea"]).toContain(name);
  });
});
