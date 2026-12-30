import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { markAnswer } from "./marking";
import { stageRecap } from "./recap";
import type { EvidenceDoc, ExtensionPart } from "./types";

/* The Module 2 extension's story holds together (standard, rules 1 to 6):
 * every fact a part relies on is in a document the learner can see at that
 * moment, the answers follow from those documents, and the report and the
 * reflection say nothing the job did not show. */

const ext = EXTENSIONS[2];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const docText = (docs: readonly EvidenceDoc[] | undefined) => (docs ?? []).flatMap((d) => [d.title, d.via, ...d.lines]).join("\n");

describe("the scope in Nadia's email", () => {
  it("contains every rule the sort and the picks lean on", () => {
    for (const rule of ["passive reconnaissance of kestrelferries.range", "do not log in to anything", "do not scan or probe", "do not contact our staff", "ring me straight away", "Friday"]) {
      expect(email).toContain(rule);
    }
  });
  it("is quoted word for word where a later stage needs it", () => {
    const urgent = part("pick", "urgent");
    const quote = urgent.prompt.match(/"([^"]+)"/)?.[1] ?? "";
    expect(quote.length).toBeGreaterThan(10);
    expect(email).toContain(quote);
  });
  it("sorts four passive actions, three ruled out and one question", () => {
    const sort = part("buckets", "sort");
    expect(sort.items).toHaveLength(8);
    expect(sort.items.filter((i) => i.bucket === "in")).toHaveLength(4);
    expect(sort.items.filter((i) => i.bucket === "out")).toHaveLength(3);
    expect(sort.items.filter((i) => i.bucket === "ask")).toHaveLength(1);
  });
});

describe("the people", () => {
  const p = part("answer", "email");
  const text = docText(p.docs);
  it("shows the name and the pattern the answer is built from", () => {
    expect(text).toContain("Joel Pryce, our new IT manager");
    expect(text).toContain("s.mensah@kestrelferries.range");
    expect(text).toMatch(/5 months ago/);
    expect(text).toMatch(/2 weeks ago/);
    expect(markAnswer(p, "j.pryce@kestrelferries.range").state).toBe("right");
  });
  it("gives each likely mistake a note that points at something on screen", () => {
    for (const n of p.near) expect(n.note).toMatch(/Sara Mensah|post|crew page|advert/);
  });
  it("asks for the rest of the address when the name is right and only the domain is missing", () => {
    for (const typed of ["j.pryce", "J.Pryce", " j.pryce. ", "j.pryce@", "j.pryce@kestrelferries"]) {
      const m = markAnswer(p, typed);
      expect(m.state, typed).toBe("near");
      if (m.state === "near") {
        expect(m.note, typed).toMatch(/Right|Nearly/);
        expect(m.note, typed).toMatch(/rest of the address|last piece/);
        expect(m.note, typed).not.toContain("kestrelferries.range");
      }
    }
  });
  it("never needs the job advert to give an address", () => {
    const advert = p.docs.find((d) => d.tag === "JOB ADVERT");
    expect(advert?.lines.join(" ")).not.toMatch(/\.range/);
  });
});

describe("the systems and leaks", () => {
  it("marks exactly the certificate names the home page does not link to", () => {
    const p = part("pickAll", "unlinked");
    const log = p.docs?.find((d) => d.tag === "CERT LOG")?.lines ?? [];
    const links = (p.docs?.find((d) => d.tag === "WEBSITE")?.lines ?? []).join(" ");
    const unlinked = log.filter((h) => !h.startsWith("www.") && !links.includes(h));
    expect(p.options.filter((o) => o.correct).map((o) => o.text).sort()).toEqual([...unlinked].sort());
    expect(p.options.map((o) => o.text).sort()).toEqual(log.filter((h) => !h.startsWith("www.")).sort());
  });
  it("joins the PDF's author, the paste and the crew page on one username", () => {
    const p = part("answer", "owner");
    const text = docText(p.docs);
    expect(text).toContain("Author:   r.avery");
    expect(text).toContain("ROTA_USER=r.avery");
    expect(text).toContain("Captain Rhys Avery");
    expect(text).not.toMatch(/\\/);
  });
});

describe("the report and the reflection", () => {
  const report = part("compose", "report");
  const right = report.slots.map((s) => s.options.find((o) => o.correct)?.text ?? "").join(" ");
  // What the learner has read, plus the address they worked out themselves.
  const seen = [docText(part("answer", "email").docs), part("answer", "email").accept[0], docText(part("pickAll", "unlinked").docs), docText(part("answer", "owner").docs)].join("\n");
  it("names only facts the learner has seen", () => {
    for (const fact of ["j.pryce@kestrelferries.range", "rota-test", "r.avery", "Rhys Avery", "paste.range/k7r2", "intranet-2019", "mail"]) {
      expect(right).toContain(fact);
      expect(seen).toContain(fact);
    }
  });
  it("cannot be guessed by length: the right line is the longest in a third of the slots at most, and the shortest in none", () => {
    const longest = report.slots.filter((s) => {
      const r = s.options.find((o) => o.correct)?.text.length ?? 0;
      return s.options.every((o) => o.correct || o.text.length < r);
    });
    expect(longest.length).toBeLessThanOrEqual(2);
    for (const s of report.slots) {
      const r = s.options.find((o) => o.correct)?.text.length ?? 0;
      expect(s.options.some((o) => !o.correct && o.text.length < r), s.label).toBe(true);
    }
  });
  it("recaps what stages 2 and 3 found before the report", () => {
    const groups = stageRecap(ext, 3).map((g) => g.items.join(" ")).join(" ");
    for (const fact of ["j.pryce@kestrelferries.range", "rota-test.kestrelferries.range", "intranet-2019.kestrelferries.range", "Rhys Avery"]) expect(groups).toContain(fact);
  });
  it("ties each reflection question to a different Module 2 idea", () => {
    expect(new Set(ext.reflection.map((q) => q.idea)).size).toBe(5);
  });
});
