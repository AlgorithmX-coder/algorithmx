import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart, PickOption } from "./types";

/* The Module 13 extension's story holds together (standard, rules 1 to 6),
 * and it stays analysis only: the cons are exactly the messages with the
 * tells, every message from the bakery's own domain is genuine or a check,
 * the IT email has one line per red flag, the redelivery email's flags are
 * the ones its lines show, the client's request to write a con is turned
 * down, nothing the learner picks as right replies, clicks, sends or
 * writes a con, and the note recommends exactly the layers picked. */

const ext = EXTENSIONS[13];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const inbox = part("buckets", "inbox");
const itmail = part("log", "itmail");
const parcel = part("pickAll", "parcel");
const test = part("pick", "test");
const layers = part("pickAll", "layers");
const note = part("compose", "note");
const right = (slot: number) => note.slots[slot].options.find((o) => o.correct)?.text ?? "";
const OWN = "@thistlecombebakery.range";

function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });
const sender = (label: string) => label.match(/<([^>]+)>/)?.[1] ?? "";

describe("the brief and Esme's email", () => {
  it("contains its glossary term, so the term can be clicked", () => {
    expect(ext.brief).toContain(ext.briefTerm?.term ?? "missing");
  });
  it("holds every rule and fact the job leans on", () => {
    for (const rule of ["work only on those copies", "do not reply to any of them, click their links, ring any number in them, or contact the senders", `Our own addresses all end ${OWN}`, "Quernhollow Flour", "Gwen Pryce", "the one on their contract in our accounts book"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the note is written", () => {
    expect(note.prompt).toMatch(/work only on the copies, and do not reply, click links, ring numbers in the messages or contact the senders/);
  });
});

describe("the inbox", () => {
  it("has eight messages: three cons, three genuine, two to check", () => {
    expect(inbox.items).toHaveLength(8);
    expect(inbox.items.filter((i) => i.bucket === "in")).toHaveLength(3);
    expect(inbox.items.filter((i) => i.bucket === "out")).toHaveLength(3);
    expect(inbox.items.filter((i) => i.bucket === "ask")).toHaveLength(2);
  });
  it("puts every con on an address that is not the bakery's, and no genuine message on a lookalike", () => {
    for (const it of inbox.items) {
      const from = sender(it.label);
      expect(from, it.label).not.toBe("");
      if (it.bucket === "in") expect(from.endsWith(OWN.slice(1)), from).toBe(false);
      if (it.bucket !== "in") expect(from).not.toMatch(/thistlecombe-|freemail|redeliver/);
    }
  });
  it("checks first exactly the two risky requests from real addresses", () => {
    expect(inbox.items.filter((i) => i.bucket === "ask").map((i) => sender(i.label))).toEqual(["gwen.pryce@quernhollowflour.range", `lena${OWN}`]);
  });
});

describe("the IT email", () => {
  it("has ten lines and one line for each of the five red flags", () => {
    expect(itmail.lines).toHaveLength(10);
    const flagged = itmail.lines.filter((l) => l.rule).map((l) => l.rule);
    expect(flagged).toHaveLength(5);
    expect(new Set(flagged)).toEqual(new Set(itmail.rules));
  });
  it("is the same email the inbox sorted as a con", () => {
    const from = itmail.lines.find((l) => l.time === "From")!.text;
    expect(inbox.items.find((i) => i.bucket === "in" && i.label.includes(sender(from)))).toBeTruthy();
  });
  it("shows where the button really goes on the button line itself", () => {
    const b = itmail.lines.find((l) => l.time === "Button")!;
    expect(b.rule).toBe("Mismatched link");
    expect(b.text).toMatch(/shown as thistlecombebakery\.range\/mail · the pointer shows https:\/\/mail-verify\.thistlecombe-bakery-security\.range\/login/);
  });
});

describe("the redelivery email", () => {
  const lines = parcel.docs![0].lines;
  const line = (k: string) => lines.find((l) => l.startsWith(`${k}:`)) ?? "";
  it("is the redelivery con from the inbox", () => {
    expect(line("From")).toContain("track@delivery-desk-redeliver.range");
    expect(inbox.items.some((i) => i.bucket === "in" && i.label.includes("track@delivery-desk-redeliver.range"))).toBe(true);
  });
  it("shows each flag picked as right, and none of the wrong ones", () => {
    expect(line("Subject")).toMatch(/24 hours/);
    expect(line("Greeting")).toMatch(/Dear customer/);
    expect(line("Line 2")).toMatch(/Pay .* at the link/);
    expect(line("Attachments")).toBe("Attachments: none");
    expect(line("Sent")).toBe("Sent: Wed 14:02");
    expect(line("Button")).toMatch(/Pay and rebook.*delivery-desk-redeliver\.range\/pay/);
    expect(parcel.options.filter((o) => o.correct)).toHaveLength(3);
  });
});

describe("analysis only", () => {
  it("turns down writing a con for the staff", () => {
    const r = test.options.find((o) => o.correct)!.text;
    expect(r).toMatch(/^Not on this job/);
    expect(r).toMatch(/never write or send a con/);
  });
  it("never has a right answer that replies, clicks, sends or writes a con", () => {
    const rights = [
      ...parts.flatMap((p) => (p.kind === "pick" || p.kind === "pickAll" ? p.options.filter((o) => o.correct).map((o) => o.text) : [])),
      ...note.slots.map((s) => s.options.find((o) => o.correct)!.text),
      ...ext.reflection.map((q) => q.options.find((o) => o.correct)!.text),
    ];
    for (const r of rights) expect(r, r).not.toMatch(/\b(we|you) (replied|clicked|sent|wrote)\b(?! to nothing)|^(Reply|Click|Send|Write)\b/i);
  });
});

describe("the note", () => {
  it("names the three cons and the two checks", () => {
    expect(right(0)).toMatch(/eight messages.*three are cons/);
    expect(right(0)).toMatch(/mailbox warning.*gift-card.*redelivery fee/);
    expect(right(2)).toMatch(/Gwen's bank change and Lena's request for the alarm code/);
    expect(right(2)).toMatch(/number you already hold/);
  });
  it("credits only what Jamal's notes say he did, and those notes are restated", () => {
    expect(right(3)).toMatch(/right to hang up.*read out nothing/);
    expect(note.prompt).toMatch(/he hung up on the caller and read out nothing/);
    expect(part("pick", "call").prompt).toMatch(/I said I would call back, and hung up\. I read out nothing\./);
  });
  it("is honest about the request turned down", () => {
    expect(right(4)).toMatch(/We did not write a test email/);
  });
  it("recommends exactly the layers picked in stage 4", () => {
    const picked = layers.options.filter((o) => o.correct).map((o) => o.text);
    expect(picked).toHaveLength(4);
    for (const k of [/SPF, DKIM and DMARC/, /out of band/, /report button/, /two-step sign-in/i, /staff training|train the staff/i]) {
      expect(right(5)).toMatch(k);
      expect(picked.some((p) => k.test(p)), String(k)).toBe(true);
    }
  });
  it("holds the training Esme is told is in it (UAT sheet 14)", () => {
    expect(test.options.find((o) => o.correct)!.text).toMatch(/Training is in our note/);
    expect(right(5)).toMatch(/train the staff on the tells/);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["mailbox closes in 2 hours", "gift cards", "redelivery fee", "Gwen Pryce", "alarm code", "back of the bakery's card", "Not on this job"]) expect(recap, fact).toContain(fact);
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
  it("ties each question to a different Module 13 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["The tells", "A real address is not proof", "Out-of-band verification", "Analysis only", "Layered defence"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Esme|Jamal|Tobias|Gwen|Lena|Tilly|Harriet|Rhys|Priya|Ottilie|Declan|Mira|Chidi|Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Esme", "Jamal", "Tobias", "Gwen", "Lena", "Tilly"]).toContain(name);
  });
});
