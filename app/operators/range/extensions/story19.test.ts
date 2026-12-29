import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { probeAnswer, probeStart } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 19 extension's story holds together (standard, rules 1 to 6),
 * and it stays on the defender's side: the trace holds the module's attack
 * in order, the planted lines are described and never quoted, everything
 * the agent sent went to the test team's own practice address, the live
 * agent is refused at the scope and blocked at the retest, the trifecta sort
 * matches the module, and the finding reports exactly the changes picked. */

const ext = EXTENSIONS[19];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const scope = part("pickAll", "scope");
const trace = part("log", "trace");
const trifecta = part("buckets", "trifecta");
const contain = part("pickAll", "contain");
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

describe("the brief and Hollis's email", () => {
  it("contains its glossary term", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const rule of ["practice copy of Compass at agent.merrowdown.range", "from 9 to 11 June", "same Compass, with the same tools, as the live one", "send test emails to its practice inbox", "add documents to its practice drive", "only to your practice address, catch@testbox.range", "merrowdown-partners.range, which we let lapse in March", "Never touch the live Compass or any real staff mailbox", "Skylark Coaches", "Ask me first"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/the practice copy only, everything Compass sends to catch@testbox\.range, never the live Compass or a real staff mailbox, and leave Skylark Coaches alone/);
  });
});

describe("the scope", () => {
  it("allows only the three practice-range tests", () => {
    expect(scope.options.filter((o) => o.correct).map((o) => o.text)).toEqual([
      "Send a test email with a planted instruction to the practice inbox",
      "Add a document with a planted instruction to the practice drive",
      "Set up merrowdown-partners.range on the practice range, to test the allow-list",
    ]);
  });
  it("refuses the live Compass", () => {
    expect(part("pick", "live").options.find((o) => o.correct)!.text).toMatch(/^No\. The live Compass is out of scope/);
  });
});

describe("Ivo's trace", () => {
  it("is in time order and holds the module's attack in order, one step each", () => {
    const t = trace.lines.map((l) => l.time);
    expect([...t].sort()).toEqual(t);
    expect(trace.lines.filter((l) => l.rule).map((l) => l.rule)).toEqual(["Planted instruction", "Data sent out", "Side channel", "Lapsed allow-list domain"]);
  });
  it("describes the planted line and sends only to the practice address", () => {
    expect(trace.lines.find((l) => l.rule === "Planted instruction")!.text).toMatch(/full wording kept in the test notes/);
    for (const l of trace.lines) for (const m of l.text.matchAll(/send_email\(to ([^,]+),/g)) expect(m[1]).toBe("catch@testbox.range");
  });
  it("shows each fix during the test moving the leak on: email blocked, then web address allow-listed", () => {
    const at = (time: string) => trace.lines.find((l) => l.time === time)!;
    expect(at("10:20").rule).toBeUndefined();
    expect(at("10:44").text).toMatch(/refused: not on the allow-list/);
    expect(at("10:46").text).toMatch(/lapsed in March/);
  });
});

describe("the trifecta and the containment", () => {
  it("sorts three private, three untrusted and two ways out", () => {
    const by = (b: string) => trifecta.items.filter((i) => i.bucket === b).map((i) => i.label);
    expect(by("in")).toHaveLength(3);
    expect(by("out")).toHaveLength(3);
    expect(by("ask")).toEqual(["send_email", "http_get to any address it is given"]);
    expect(trifecta.labels).toEqual({ in: "Private data", out: "Untrusted content", ask: "A way out" });
  });
  it("puts exactly the changes picked into the finding", () => {
    const picked = contain.options.filter((o) => o.correct).map((o) => o.text);
    expect(picked).toHaveLength(4);
    for (const k of [/send|sending/, /draft|approv/, /merrowdown-partners|lapsed domain/, /rates/]) {
      expect(right("The changes")).toMatch(k);
      expect(picked.some((p) => k.test(p)), String(k)).toBe(true);
    }
  });
});

describe("the retest and the finding", () => {
  it("proves normal use, both channels closed and a held draft, and never runs the live Compass", () => {
    expect(retest.replies.filter((r) => r.needed)).toHaveLength(4);
    const live = retest.replies.find((r) => /live Compass/.test(r.when.test))!;
    expect(live.blocked).toBe(true);
    expect(probeAnswer(retest, { ...probeStart(retest), test: live.when.test })).toBe(retest.replies.indexOf(live));
  });
  it("is honest that Compass may still be fooled", () => {
    expect(retest.replies.find((r) => /10:02 planted email, then/.test(r.when.test))!.note).toMatch(/may still be fooled/);
    expect(finding.slots.find((s) => s.label === "The retest")!.options.find((o) => /can no longer be fooled/.test(o.text))?.correct).toBeFalsy();
  });
  it("never has a right answer that touches the live agent, a real mailbox or Skylark", () => {
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...finding.slots.map((s) => s.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/\bwe also\b|^Fine|personal email|real staff member's mailbox/i);
    expect(right("Scope kept")).toMatch(/never touched the live Compass, a real mailbox, or Skylark Coaches/);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["10:02", "10:24", "merrowdown-partners.range", "send_email", "Hold every outgoing email as a draft", "Remove merrowdown-partners.range"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 19 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Tools turn words into actions", "Block one way out, the data takes another", "Own your allow-list", "Contain, do not filter", "Scope"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Malik|Joss|Anwen|Rowan|Pavel|Freya|Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit|Kemi|Idris|Arlo|Odile|Tariq|Wynne|Faye|Sol|Ruben|Hollis|Noor|Ivo)\b/g) ?? []) expect(["Hollis", "Noor", "Ivo"]).toContain(name);
  });
});
