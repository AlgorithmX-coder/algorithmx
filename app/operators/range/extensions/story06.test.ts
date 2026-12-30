import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 6 extension's story holds together (standard, rules 1 to 6):
 * every line and run a part relies on is in the page or Jonah's notes, the
 * only test post is the module's harmless one, the runs are judged exactly
 * as they read (nothing was stolen), and the finding says only that. */

const ext = EXTENSIONS[6];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const page = part("log", "page");
const reach = part("pickAll", "reach");
const fixes = part("buckets", "fixes");
const finding = part("compose", "finding");
const notes = reach.docs?.find((d) => d.tag === "RUN NOTES")?.lines ?? [];
const notesText = notes.join("\n");
const line = (n: string) => page.lines.find((l) => l.time === n);
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });

describe("the scope in Femi's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["staging.saltmarshradio.range", "tester01", "report() collector and nothing else", "never send anything off the range", "open the wall once as admin", "Stay off the live site"]) {
      expect(email).toContain(rule);
    }
  });
});

describe("the page", () => {
  it("numbers its lines in order, and the pick-all shows it whole", () => {
    expect(page.lines.map((l) => l.time)).toEqual(page.lines.map((_, i) => String(i + 1).padStart(2, "0")));
    expect(reach.docs?.find((d) => d.tag === "PAGE")?.lines).toEqual(page.lines.map((l) => `${l.time}  ${l.text}`));
  });
  it("has four problems, one per rule, each with a clue", () => {
    const slips = page.lines.filter((l) => l.rule);
    expect(slips.map((l) => l.time)).toEqual(["02", "07", "09", "12"]);
    expect(new Set(slips.map((l) => l.rule)).size).toBe(4);
    for (const l of slips) expect(l.clue, l.time).toBeTruthy();
  });
  it("is introduced with the search tester01 typed, so line 09 can be judged before it is flagged", () => {
    expect(ext.stages[0].goal).toContain("typed <b>rain</b>");
    expect(line("09")?.text).toContain("<b>rain</b>");
  });
  it("encodes the name on 06 and leaves the post on 07 live", () => {
    expect(line("06")?.text).toContain("&lt;i&gt;tester01&lt;/i&gt;");
    expect(line("06")?.rule).toBeUndefined();
    expect(line("07")?.text).toContain("<img src=x onerror=report('tester01')>");
  });
  it("has a session cookie with no HttpOnly", () => {
    expect(line("02")?.text).toMatch(/^Set-Cookie: session=/);
    expect(line("02")?.text).not.toMatch(/HttpOnly/);
  });
  it("says the posts are cleaned of <script> tags only, and line 07 has none", () => {
    expect(line("12")?.text).toMatch(/removes <script> tags/);
    expect(line("07")?.text).not.toMatch(/<script/i);
  });
  it("is the only place a test post is written out, and it only calls report() with a word", () => {
    const withHandler = copy.filter((t) => /on(error|load)=/.test(t));
    for (const t of withHandler) for (const m of t.matchAll(/on(?:error|load)=([^\s>]+)/g)) expect(m[1], t).toMatch(/^report\('tester01'\)$/);
  });
  it("names every line the copy points at", () => {
    for (const t of copy) for (const m of t.matchAll(/\blines? (\d\d)\b/g)) expect(line(m[1]), `"${t.slice(0, 50)}" names line ${m[1]}`).toBeTruthy();
  });
});

describe("Jonah's question about line 06", () => {
  it("is not answered by anything the learner has just been shown", () => {
    const shown = [page.solved, line("06")?.note ?? "", ...page.lines.map((l) => l.clue ?? "")].join("\n");
    expect(shown).not.toMatch(/encoded|&lt;|as text|already handled|already done right/);
    expect(part("pick", "name").options.find((o) => o.correct)?.text).toMatch(/encoded as &lt;i&gt;/);
  });
  it("asks why, since the page has already marked the line fine", () => {
    expect(part("pick", "name").prompt).toMatch(/Why is that one fine/);
  });
});

describe("Jonah's notes", () => {
  it("number their runs 1 to 3, and every run the copy names is in them", () => {
    const nums = notes.flatMap((l) => l.match(/^Run (\d+)/)?.[1] ?? []).map(Number);
    expect(nums).toEqual([1, 2, 3]);
    for (const t of copy) for (const m of t.matchAll(/\bruns? (\d)\b/gi)) expect(nums, t.slice(0, 60)).toContain(Number(m[1]));
  });
  it("collected only a word, nothing left the range, and the post was deleted", () => {
    expect(notesText).toMatch(/report\(\) received "tester01" again, from Femi's browser/);
    expect(notesText).toMatch(/no session was collected/);
    expect(notesText).toMatch(/Nothing was sent off the range/);
    expect(notesText).toMatch(/deleted after run 2/);
  });
  it("are judged in the pick-all exactly as they read", () => {
    const said = (re: RegExp) => reach.options.find((o) => re.test(o.text));
    expect(said(/session was stolen/)?.correct).toBeFalsy();
    expect(said(/player script/)?.correct).toBeFalsy();
    expect(said(/names are shown as live HTML/)?.correct).toBeFalsy();
    expect(reach.options.filter((o) => o.correct)).toHaveLength(3);
    expect(reach.prompt).toMatch(/^Six /);
  });
});

describe("the fixes", () => {
  it("are two fixes, three backups and three that do not hold, eight in all", () => {
    expect(fixes.items.filter((i) => i.bucket === "in")).toHaveLength(2);
    expect(fixes.items.filter((i) => i.bucket === "ask")).toHaveLength(3);
    expect(fixes.items.filter((i) => i.bucket === "out")).toHaveLength(3);
    expect(fixes.prompt).toMatch(/eight changes/);
  });
});

describe("the finding", () => {
  it("never claims a theft", () => {
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/stolen|sent the admin cookie/i);
  });
  it("says who ran what: posts from tester01, and Femi's run as admin", () => {
    expect(allStrings(ext).join("\n")).not.toMatch(/tester01 only[,.:]|ran on staging as tester01/);
    expect(reach.docs?.find((d) => d.tag === "RUN NOTES")?.title).toMatch(/Femi as admin in run 2/);
    expect(right(4)).toMatch(/Every post came from tester01, and you opened the wall once as admin/);
  });
  it("names the fix already working on the name field, and the clean-up", () => {
    expect(right(2)).toMatch(/listener name already is/);
    expect(right(4)).toMatch(/deleted after run 2/);
    expect(finding.prompt).toMatch(/deleted the test post after run 2/);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["Set-Cookie: session=", "onerror=report('tester01')", "<b>rain</b>", "stripScripts()", "staff included", "HttpOnly", "Content-Security-Policy", "sanitiser"]) expect(recap, fact).toContain(fact);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 6 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["The browser trusts the page", "Stored and reflected", "Event handlers", "Output encoding", "HttpOnly and CSP"]);
  });
  it("names only people from this job", () => {
    const all = allStrings(ext.reflection).join(" ");
    for (const name of all.match(/\b(Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara)\b/g) ?? []) expect(["Femi", "Nell", "Jonah"]).toContain(name);
  });
});
