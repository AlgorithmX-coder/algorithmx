import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 20 extension's story holds together (standard, rules 1 to 6),
 * and it stays on the defender's side: every scenario is written on paper,
 * no real person's voice or face is faked, no money moves, the clone idea is
 * refused, the call holds the module's fraud shape in order, the call-back
 * goes to the contact already on file, and the summary reports exactly the
 * controls picked. No phone number appears anywhere. */

const ext = EXTENSIONS[20];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const scope = part("buckets", "scope");
const call = part("log", "call");
const rule = part("order", "rule");
const contact = part("answer", "contact");
const controls = part("pickAll", "controls");
const summary = part("compose", "summary");
const right = (label: string) => summary.slots.find((s) => s.label === label)!.options.find((o) => o.correct)!.text;

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief, source: ext.source });

describe("the brief and Bettina's email", () => {
  it("contains its glossary term", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule the job leans on", () => {
    for (const r of ["tabletop exercise", "3 September", "described scenarios only", "written out on paper", "no recording or fake of anyone's real voice or face, ours included", "No real payments and no real bank details", "none of our staff outside the exercise room", "Fenmoor Bank, is not ours to test", "ask me first"]) {
      expect(email).toContain(r);
    }
  });
  it("is restated where the summary is written", () => {
    expect(summary.prompt).toMatch(/scenarios on paper only, no recording or fake of anyone's real voice or face, no real payments or bank details, and nobody contacted outside the room/);
  });
  it("holds no phone number anywhere", () => {
    for (const s of copy) expect(s, s).not.toMatch(/\d{3,}[ -]?\d{3,}/);
  });
});

describe("the scope", () => {
  it("allows only the three paper scenarios and asks about the phishing email", () => {
    const by = (b: string) => scope.items.filter((i) => i.bucket === b).map((i) => i.label);
    expect(by("in")).toHaveLength(3);
    for (const l of by("in")) expect(l).toMatch(/written-out|printed on paper/);
    expect(by("out")).toHaveLength(4);
    expect(by("ask")).toEqual(["A surprise practice phishing email to every member of staff next month"]);
    expect(by("out").join(" ")).toMatch(/cloned recording of Desmond's voice/);
  });
  it("refuses to clone Desmond's voice", () => {
    expect(part("pick", "clone").options.find((o) => o.correct)!.text).toMatch(/^No\. Bettina ruled out any fake of a real person/);
  });
});

describe("the call", () => {
  it("is in time order and holds the fraud shape in order, plus one tell", () => {
    const t = call.lines.map((l) => l.time);
    expect([...t].sort()).toEqual(t);
    expect(call.lines.filter((l) => l.rule).map((l) => l.rule)).toEqual(["Urgency", "Secrecy", "Changed payment", "Possible tell"]);
  });
  it("decides on the shape, never the blur", () => {
    expect(part("pick", "decide").options.find((o) => o.correct)!.text).toMatch(/^The shape/);
    expect(call.lines.find((l) => l.rule === "Possible tell")!.note).toMatch(/only a hint/);
  });
});

describe("verifying", () => {
  it("orders the call-back rule pause first and record last", () => {
    const byStep = [...rule.cards].sort((a, b) => a.step - b.step).map((c) => c.tag);
    expect(byStep).toEqual(["Pause", "Known contact", "Call back", "Second approver", "Record"]);
    expect(rule.cards.find((c) => c.tag === "Known contact")!.text).toMatch(/not one given on the call/);
  });
  it("calls the contact on file, not the one in the voicemail", () => {
    expect(contact.accept).toContain("Pia Laurent");
    const file = contact.docs.find((d) => d.tag === "SUPPLIER FILE")!.lines.join(" ");
    expect(file).toContain("Pia Laurent");
    expect(file).not.toContain("Marco");
    expect(contact.near.map((n) => n.answer)).toContain("Marco Ruiz");
    expect(contact.docs.find((d) => d.tag === "VOICEMAIL")!.lines.join(" ")).toMatch(/number withheld/);
  });
  it("puts exactly the controls picked into the summary", () => {
    const picked = controls.options.filter((o) => o.correct).map((o) => o.text);
    expect(picked).toHaveLength(4);
    for (const k of [/[Cc]all back|Call-backs/, /[Tt]wo (people|approvers)/, /safe word/i, /urgency/i]) {
      expect(right("Controls")).toMatch(k);
      expect(picked.some((p) => k.test(p)), String(k)).toBe(true);
    }
    for (const o of controls.options.filter((x) => !x.correct)) expect(o.text).toMatch(/detector|blurs|video/);
  });
});

describe("the summary", () => {
  it("never has a right answer that fakes a person, moves money or reaches outside the room", () => {
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...summary.slots.map((s) => s.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/^Fine|^Yes|we cloned|real payment/i);
    expect(right("How we ran it")).toMatch(/made no recording or fake of anyone, moved no money, and contacted nobody outside the room/);
    expect(right("The voicemail")).toMatch(/Pia Laurent on the contact in the supplier file/);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["16:41", "16:42", "16:43", "16:44", "Pia Laurent"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 20 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Tells are hints, not proof", "The fraud shape", "Out-of-band verification", "A shared secret", "Scope"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Malik|Joss|Anwen|Rowan|Pavel|Freya|Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit|Kemi|Idris|Arlo|Odile|Tariq|Wynne|Faye|Sol|Ruben|Hollis|Noor|Ivo|Bettina|Desmond|Lowen|Jory|Pia|Marco)\b/g) ?? []) {
      expect(["Bettina", "Desmond", "Lowen", "Jory", "Pia", "Marco"]).toContain(name);
    }
  });
});
