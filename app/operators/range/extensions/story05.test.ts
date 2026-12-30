import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import { ExtensionPartView } from "./surfaces";
import type { ExtensionPart } from "./types";

/* The Module 5 extension's story holds together (standard, rules 1 to 6):
 * every function, test and value a part relies on is in Leo's code or Mo's
 * notes, the notes are judged exactly as they read, the fixes match the
 * code, and the finding never claims a test that was not run. */

const ext = EXTENSIONS[5];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const code = part("log", "code");
const proved = part("pickAll", "proved");
const fixes = part("buckets", "fixes");
const finding = part("compose", "finding");
const codeText = code.lines.map((l) => l.text).join("\n");
const notes = proved.docs?.[0].lines ?? [];
const notesText = notes.join("\n");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });

describe("the scope in Ruth's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["staging.pennantvets.range", "tester01", "test pets", "Every test must only read", "not even a test pet", "Stay off the live site", "test staff account", "has attached the code"]) {
      expect(email).toContain(rule);
    }
  });
  it("is quoted word for word where a later stage needs it", () => {
    const further = part("pick", "further");
    const quote = further.prompt.match(/email said: "([^"]+)"/)?.[1] ?? "";
    expect(quote.length).toBeGreaterThan(20);
    expect(email).toContain(quote);
  });
});

describe("Leo's code", () => {
  it("numbers its lines in order", () => {
    expect(code.lines.map((l) => l.time)).toEqual(code.lines.map((_, i) => String(i + 1).padStart(2, "0")));
  });
  it("indents the lines inside each function, and the player shows the indent", () => {
    let inside = false;
    for (const l of code.lines) {
      if (l.text === "}") inside = false;
      expect(l.text.startsWith("  "), l.text).toBe(inside);
      if (l.text.startsWith("function")) inside = true;
    }
    const html = renderToStaticMarkup(createElement(ExtensionPartView, { part: code, n: "1 of 2", callsign: "OSPREY", onSolved: () => {} }));
    expect(html.match(/class="tx" style="padding-left:2ch"/g)).toHaveLength(code.lines.filter((l) => l.text.startsWith("  ")).length);
  });
  it("has five problems, each with a clue, and joins input into SQL in exactly two places", () => {
    const slips = code.lines.filter((l) => l.rule);
    expect(slips).toHaveLength(5);
    for (const l of slips) expect(l.clue, l.text).toBeTruthy();
    expect(slips.filter((l) => l.rule === "Input joined into SQL").map((l) => l.text)).toEqual([expect.stringContaining("+ term +"), expect.stringContaining("+ clean +")]);
  });
  it("has one parameterised query, in findAppointment, and it is not flagged", () => {
    const withPlaceholder = code.lines.filter((l) => l.text.includes("= ?"));
    expect(withPlaceholder).toHaveLength(1);
    expect(withPlaceholder[0].rule).toBeUndefined();
    const at = code.lines.indexOf(withPlaceholder[0]);
    expect(code.lines.slice(0, at).reverse().find((l) => l.text.startsWith("function"))?.text).toMatch(/findAppointment/);
  });
  it("defines every function the copy names", () => {
    for (const t of copy) for (const fn of t.match(/\b(searchPets|findAppointment|staffLogin)\b/g) ?? []) expect(codeText).toContain(`function ${fn}(`);
  });
  it("connects as an account that can change and delete", () => {
    expect(code.lines.find((l) => l.rule === "More access than needed")?.text).toMatch(/pennant_admin.*change and delete every table/);
  });
});

describe("Mo's notes", () => {
  it("number their tests 1 to 6, and every test the copy names is in them", () => {
    const nums = notes.flatMap((l) => l.match(/^Test (\d+)/)?.[1] ?? []).map(Number);
    expect(nums).toEqual([1, 2, 3, 4, 5, 6]);
    for (const t of copy) for (const m of t.matchAll(/\btests? (\d)(?: and (\d))?/gi)) for (const n of [m[1], m[2]].filter(Boolean)) expect(nums, `"${t.slice(0, 60)}"`).toContain(Number(n));
  });
  it("say every test only read, and the sign-in was not tested", () => {
    expect(notesText).toMatch(/Every test only read\. Nothing was changed or deleted\./);
    expect(notes.find((l) => l.startsWith("Test 6"))).toMatch(/not tested yet/);
  });
  it("show the error with the query, the staff table through the search, and the lookup holding", () => {
    expect(notes.find((l) => l.startsWith("Test 2"))).toMatch(/SQLITE_ERROR.*SELECT name, species, next_visit FROM pets/);
    expect(notes.find((l) => l.startsWith("Test 4"))).toMatch(/staff emails, password hashes and roles/);
    expect(notes.find((l) => l.startsWith("Test 5"))).toMatch(/No appointment with that reference/);
  });
  it("hold the values the copy uses", () => {
    for (const v of ["Biscuit", "PV-1042"]) for (const t of copy.filter((x) => x.includes(v))) expect(notesText + codeText, t).toContain(v);
  });
  it("are judged in the pick-all exactly as they read", () => {
    const said = (re: RegExp) => proved.options.find((o) => re.test(o.text));
    expect(said(/appointment lookup is open/)?.correct).toBeFalsy();
    expect(said(/sign in as staff/)?.correct).toBeFalsy();
    expect(said(/damaged/)?.correct).toBeFalsy();
    expect(proved.options.filter((o) => o.correct)).toHaveLength(3);
    expect(proved.prompt).toMatch(/^Six /);
  });
});

describe("the fixes", () => {
  it("are two fixes, three seatbelts and four that do not hold, nine in all", () => {
    expect(fixes.items.filter((i) => i.bucket === "in")).toHaveLength(2);
    expect(fixes.items.filter((i) => i.bucket === "ask")).toHaveLength(3);
    expect(fixes.items.filter((i) => i.bucket === "out")).toHaveLength(4);
    expect(fixes.prompt).toMatch(/nine changes/);
  });
  it("put the ? in both places the code joins input into SQL", () => {
    const fixText = fixes.items.filter((i) => i.bucket === "in").map((i) => i.label).join(" ");
    expect(fixText).toMatch(/searchPets|search term/);
    expect(fixText).toMatch(/staffLogin/);
  });
});

describe("the read-only accounts", () => {
  it("never cut the staff sign-in off from the staff table it reads", () => {
    expect(codeText).toMatch(/function staffLogin[\s\S]*FROM staff/);
    for (const t of copy) if (/account that can only read/.test(t) && !/^Once|^If either/.test(t)) expect(t).toMatch(/sign-in its own that can only read the staff table/);
    for (const t of copy) expect(t).not.toMatch(/connect the website as an account/i);
    const seatbelt = fixes.items.find((i) => /only read/.test(i.label));
    expect(seatbelt?.bucket).toBe("ask");
    expect(right(2)).toMatch(/staff sign-in its own/);
  });
});

describe("the finding", () => {
  it("never claims the sign-in was tested", () => {
    expect(right(3)).toMatch(/not tested yet/);
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/sign in as staff with no password/);
  });
  it("names the fix the code already uses, and only read-only testing", () => {
    expect(right(1)).toContain("findAppointment");
    expect(right(4)).toMatch(/only read/);
    expect(right(4)).toContain("tester01");
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["findAppointment", "staff emails and password hashes", "+ term +", "pennant_admin", "PV-1042 shape", "staffLogin"]) expect(recap, fact).toContain(fact);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 5 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Input becomes code", "Errors give it away", "UNION reads other tables", "Parameterised queries", "Least privilege"]);
  });
  it("names only people from this job", () => {
    const all = allStrings(ext.reflection).join(" ");
    for (const name of all.match(/\b(Ruth|Leo|Mo|Zara|Hana|Owen|Ravi|Megan)\b/g) ?? []) expect(["Ruth", "Leo", "Mo"]).toContain(name);
  });
});
