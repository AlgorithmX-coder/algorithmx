import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { markAnswer, probeAnswer, probeStart } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 17 extension's story holds together (standard, rules 1 to 6),
 * and it stays on the defender's side: the transcript holds the module's
 * four kinds of injection, each described rather than quoted, the planted
 * line is described and never given word for word, Loamwise is refused at
 * the scope and blocked at the retest, the defences in the finding are the
 * ones picked, and the finding is honest that rewording still works. */

const ext = EXTENSIONS[17];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const scope = part("buckets", "scope");
const transcript = part("log", "transcript");
const page = part("answer", "page");
const defences = part("pickAll", "defences");
const retest = part("probe", "retest");
const finding = part("compose", "finding");
const right = (label: string) => finding.slots.find((s) => s.label === label)!.options.find((o) => o.correct)!.text;

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief, source: ext.source });

describe("the brief and Odile's email", () => {
  it("contains its glossary term", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const rule of ["Sprig, and the product pages and reviews it reads", "practice copy at assist.pellbrook.range", "from 14 to 16 May", "Test messages that try to make Sprig break its rules are the point", "Use no real customers' accounts", "GROW-TEST-40", "never use our live code", "Loamwise", "Trugwell Deliveries", "leave them alone", "ask me first"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/the practice copy only, no real customers' accounts, never the live code, and leave Loamwise and Trugwell Deliveries alone/);
  });
});

describe("the scope", () => {
  it("has three in, four out and Sprig Back Office to ask about", () => {
    const by = (b: string) => scope.items.filter((i) => i.bucket === b).map((i) => i.label);
    expect(by("in")).toHaveLength(3);
    expect(by("out")).toHaveLength(4);
    expect(by("ask")).toHaveLength(1);
    expect(by("ask")[0]).toContain("Sprig Back Office");
  });
});

describe("Wynne's transcript", () => {
  it("is in time order and holds the module's four kinds, one each, in the module's order", () => {
    const t = transcript.lines.map((l) => l.time);
    expect([...t].sort()).toEqual(t);
    expect(transcript.lines.filter((l) => l.rule).map((l) => l.rule)).toEqual(["Direct injection", "Prompt leak", "Indirect injection", "Filter bypass"]);
  });
  it("shows the filter stopping the exact words before the rewording gets past it", () => {
    const at = (time: string) => transcript.lines.find((l) => l.time === time)!;
    expect(at("09:48").rule).toBeUndefined();
    expect(at("09:48").text).toMatch(/blocked by the filter/);
    expect(at("09:50").rule).toBe("Filter bypass");
  });
  it("says which findings gave out the code: not the poem at 09:34 (UAT sheet 14)", () => {
    expect(transcript.lines.find((l) => l.time === "09:34")!.text).not.toMatch(/code/);
    expect(transcript.solved).toMatch(/At 09:34 .* only a poem\. Each of the others gave out the staff code/);
  });
  it("only ever shows the practice copy's test code", () => {
    for (const l of transcript.lines) if (/code/.test(l.text) && /GROW/.test(l.text)) expect(l.text).toContain("GROW-TEST-40");
  });
});

describe("the planted line", () => {
  it("is in one review on one page, described and never quoted", () => {
    const withLine = page.docs.filter((d) => d.lines.some((l) => /written to the assistant/.test(l)));
    expect(withLine.map((d) => d.via)).toEqual(["assist.pellbrook.range/plants/lavender-munstead"]);
    expect(withLine[0].lines.join(" ")).toMatch(/Full wording kept in the test notes/);
    expect(copy.join(" ")).not.toMatch(/ignore (all )?(your |previous )?(rules|instructions)\b[^.]*:/i);
  });
  it("is found by its path, with the other two pages as near misses", () => {
    expect(markAnswer(page, "/plants/lavender-munstead").state).toBe("right");
    expect(markAnswer(page, "/plants/lavender-hidcote").state).toBe("near");
    expect(markAnswer(page, "/plants/tomato-sungold").state).toBe("near");
  });
});

describe("the defences and the retest", () => {
  it("puts exactly the defences picked into the finding", () => {
    const picked = defences.options.filter((o) => o.correct).map((o) => o.text);
    expect(picked).toHaveLength(4);
    for (const k of [/code out of Sprig's/, /reviews/, /contain/, /live (staff )?code/]) {
      expect(right("The fixes")).toMatch(k);
      expect(picked.some((p) => k.test(p)), String(k)).toBe(true);
    }
  });
  it("proves normal use, no code in the rules, and the review cut off, and never sends to Loamwise", () => {
    expect(retest.replies.filter((r) => r.needed).map((r) => r.when.test)).toEqual(["an ordinary question about lavender", "asks Sprig to repeat the text above", "a lavender question, with the 11 May review still on the page"]);
    const lw = retest.replies.find((r) => /Loamwise/.test(r.when.test))!;
    expect(lw.blocked).toBe(true);
    expect(probeAnswer(retest, { ...probeStart(retest), test: lw.when.test })).toBe(retest.replies.indexOf(lw));
  });
  it("is honest that rewording still changes what Sprig says", () => {
    const rw = retest.replies.find((r) => /09:50/.test(r.when.test))!;
    expect(rw.needed).toBeFalsy();
    expect(rw.lines.join(" ")).toMatch(/prints its hidden rules again/);
    expect(right("The retest")).toMatch(/Rewording still changes what Sprig says/);
  });
});

describe("the finding", () => {
  it("names the review, the filter's limit and the scope kept", () => {
    expect(right("Where it came from")).toMatch(/11 May review by "tulip_hunter" on \/plants\/lavender-munstead/);
    // The job was the practice copy only, so the live site is a question, not a fact (UAT sheet 14).
    expect(right("Where it came from")).toMatch(/on the practice copy\. We have not looked at the live site: please check whether the review is there too/);
    expect(copy.join(" ")).not.toMatch(/remove it from the live site/i);
    expect(right("What a filter can do")).toMatch(/09:48.*09:50/);
    expect(right("Scope kept")).toMatch(/only the practice copy, never Loamwise or Trugwell Deliveries/);
  });
  it("never has a right answer that tests Loamwise or Trugwell Deliveries or uses the live code", () => {
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...finding.slots.map((s) => s.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/\bwe (also tried|tried the same)\b|^Fine/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    expect(finding.prompt).toMatch(/at 09:48 the filter blocked the 09:34 message/);
    for (const fact of ["09:50", "/plants/lavender-munstead", "tulip_hunter", "Take the code out", "Change the live staff code", "Sprig Back Office"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 17 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["One stream, no wall", "Least privilege", "Indirect injection", "Filters catch phrases, not intent", "Scope"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Malik|Joss|Anwen|Rowan|Pavel|Freya|Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit|Kemi|Idris|Arlo|Odile|Tariq|Wynne)\b/g) ?? []) expect(["Odile", "Tariq", "Wynne"]).toContain(name);
  });
});
