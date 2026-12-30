import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 7 extension's story holds together (standard, rules 1 to 6):
 * only the two test pupils' records are ever sent, a real pupil's id is
 * blocked by the scope, the pages and the profile answer exactly as the
 * finding reports them, and the finding asks for the test role to be set
 * back. */

const ext = EXTENSIONS[7];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const records = part("probe", "records");
const pages = part("probe", "pages");
const profile = part("probe", "profile");
const fixes = part("buckets", "fixes");
const finding = part("compose", "finding");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";
const replyFor = (p: typeof records, v: Record<string, string>) =>
  p.replies.find((r) => Object.entries(r.when).every(([k, val]) => v[k] === val));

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

describe("the scope in Sunita's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["staging.kittiwakedriving.range", "tester01 (pupil P-3104", "tester02 (pupil P-3105)", "Sign in only as those two", "only read", "own profiles", "Never open a real pupil's record", "Stay off the live portal"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/staging only, tester01 and tester02 only/);
    expect(finding.prompt).toMatch(/never a real pupil's record/);
  });
});

describe("the records", () => {
  it("offer only the two test pupils and one real id, and the real id is never sent", () => {
    expect(records.fields.find((f) => f.key === "as")?.options).toEqual(["tester01", "tester02"]);
    expect(records.fields.find((f) => f.key === "id")?.options).toEqual(["P-3104", "P-3105", "P-3106"]);
    for (const as of ["tester01", "tester02"]) {
      const r = replyFor(records, { as, id: "P-3106" });
      expect(r?.blocked, as).toBe(true);
      expect(r?.needed).toBeFalsy();
    }
  });
  it("prove the gap with tester01 reading tester02's record", () => {
    const own = replyFor(records, { as: "tester01", id: "P-3104" });
    const other = replyFor(records, { as: "tester01", id: "P-3105" });
    expect(own?.needed && other?.needed).toBe(true);
    expect(other?.status).toBe(200);
    expect(other?.lines.join(" ")).toMatch(/P-3105 · tester02/);
    expect(other?.lines.join(" ")).toMatch(/Pickup/);
  });
  it("show only test pupils in every reply", () => {
    for (const r of records.replies) for (const l of r.lines) if (/^Pupil /.test(l)) expect(l).toMatch(/test pupil/);
  });
  it("never name a pupil id outside the three on offer", () => {
    for (const t of copy) for (const m of t.matchAll(/P-\d{4}/g)) expect(["P-3104", "P-3105", "P-3106"], t.slice(0, 60)).toContain(m[0]);
  });
  it("only ever name P-3106 as unsent, except in a wrong choice", () => {
    const wrong = new Set([...finding.slots, ...ext.reflection].flatMap((s) => s.options.filter((o) => !o.correct).map((o) => o.text)));
    for (const t of copy.filter((x) => x !== "P-3106" && !wrong.has(x) && x.includes("P-3106"))) expect(t, t.slice(0, 60)).toMatch(/never|not a test pupil|not one of the test pupils|never happened|unsent|real pupil/);
  });
});

describe("the pages", () => {
  it("are the three on Tomasz's site map, with one open and one refused", () => {
    expect(pages.fields[0].options).toEqual(["/portal/home", "/instructor/diary", "/office/staff"]);
    expect(replyFor(pages, { path: "/instructor/diary" })?.status).toBe(200);
    expect(replyFor(pages, { path: "/office/staff" })?.status).toBe(403);
    for (const p of ["/portal/home", "/instructor/diary", "/office/staff"]) expect(email + pages.prompt).toContain(p);
  });
  it("every path the copy names is on the site map", () => {
    for (const t of copy) for (const m of t.matchAll(/\/(portal|instructor|office)\/[a-z]+/g)) expect(pages.fields[0].options, t.slice(0, 60)).toContain(m[0]);
  });
});

describe("the diary", () => {
  const diary = replyFor(pages, { path: "/instructor/diary" });
  it("shows only the two test pupils, at the times and addresses their records give", () => {
    const lessons = (diary?.lines ?? []).slice(1);
    expect(lessons).toHaveLength(2);
    for (const l of lessons) expect(l).toMatch(/test pupil/);
    for (const as of ["tester01", "tester02"]) {
      const own = replyFor(records, { as, id: as === "tester01" ? "P-3104" : "P-3105" })?.lines.join(" ") ?? "";
      const [, when] = own.match(/next: (\w+ \d\d:\d\d)/) ?? [];
      const [, where] = own.match(/Pickup: (.+)$/) ?? [];
      expect(lessons.some((l) => l.startsWith(when) && l.includes(as) && l.endsWith(where)), as).toBe(true);
    }
  });
  it("is allowed by Sunita, and the learner is told whose lessons it holds before opening it", () => {
    for (const t of [email, pages.prompt]) expect(t).toMatch(/holds only the two test pupils' lessons/);
    expect(right(1)).toMatch(/Staging holds only test pupils/);
  });
});

describe("the profile", () => {
  it("starts as a pupil, saves the name, and saves the role it should not", () => {
    expect(profile.fields.map((f) => f.options[0])).toEqual(["Tess Test", "pupil"]);
    expect(profile.oneAtATime).toBeTruthy();
    expect(replyFor(profile, { name: "Tess T.", role: "pupil" })?.lines.join(" ")).toMatch(/name: Tess T\. · role: pupil/);
    expect(replyFor(profile, { name: "Tess Test", role: "instructor" })?.lines.join(" ")).toMatch(/role: instructor/);
  });
  it("only ever offers pupil and instructor, so the copy never claims admin", () => {
    expect(profile.fields[1].options).toEqual(["pupil", "instructor"]);
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/\badmin\b/i);
  });
});

describe("the fixes", () => {
  it("are four fixes, three that only hide it and two that check the wrong thing, nine in all", () => {
    expect(fixes.items).toHaveLength(9);
    expect(fixes.items.filter((i) => i.bucket === "in")).toHaveLength(4);
    expect(fixes.items.filter((i) => i.bucket === "out")).toHaveLength(3);
    expect(fixes.items.filter((i) => i.bucket === "ask")).toHaveLength(2);
    expect(fixes.prompt).toMatch(/nine changes/);
  });
  it("put random ids with the ones that only hide it, as Ellis is told", () => {
    expect(fixes.items.find((i) => /random/.test(i.label))?.bucket).toBe("out");
  });
});

describe("the finding", () => {
  it("reports each flaw as the replies proved it", () => {
    expect(right(0)).toMatch(/tester01 read tester02's record \(P-3105\)/);
    expect(right(1)).toMatch(/\/instructor\/diary opens for a pupil \(200\)/);
    expect(right(1)).toMatch(/\/office\/staff.*refuses pupils \(403\)/);
    expect(right(2)).toMatch(/role to instructor/);
  });
  it("says no real record was opened, and asks for the test role to be set back", () => {
    expect(right(4)).toMatch(/no real pupil's record was opened/);
    expect(right(4)).toMatch(/set it back to pupil/);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["P-3105", "P-3106", "/instructor/diary", "(200)", "/office/staff", "(403)", "Tess T.", "instructor", "still set to instructor"]) expect(recap, fact).toContain(fact);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 7 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Authentication and authorisation", "IDOR", "Forced browsing", "Mass assignment", "Deny by default"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara)\b/g) ?? []) expect(["Sunita", "Tomasz", "Ellis"]).toContain(name);
  });
});
