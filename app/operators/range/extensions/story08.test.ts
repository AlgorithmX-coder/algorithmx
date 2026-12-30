import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { markAnswer } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 8 extension's story holds together (standard, rules 1 to 6):
 * every value in Bram's settings file really is what its note says (the
 * encodings and ciphers are computed here, not trusted), the letter shift
 * the learner types really turns Marisol's words into the stored ones, the
 * tools match what each value is for, and the finding claims only what the
 * copies showed and that nothing found was tried. */

const ext = EXTENSIONS[8];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const settings = part("log", "settings");
const shift = part("answer", "shift");
const tools = part("buckets", "tools");
const finding = part("compose", "finding");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";
const line = (n: number) => settings.lines.find((l) => l.time === String(n))!;
/** The value of a settings line: after the first "=", before any comment. */
const value = (n: number) => line(n).text.split("=").slice(1).join("=").split("#")[0].trim();

const rot = (s: string, n: number) => s.replace(/[a-z]/gi, (c) => { const b = c <= "Z" ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b + n) % 26) + b); });
const fromBase64 = (s: string) => Buffer.from(s, "base64").toString("utf8");
const fromHex = (s: string) => Buffer.from(s, "hex").toString("utf8");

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

describe("the scope in Marisol's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["staging.copperleafflowers.range", "settings.env", "page 1 of the order export, which holds test orders only", "Work only on those copies", "do not try it anywhere", "Stay off the live shop at copperleafflowers.range", "test order T-1001"]) {
      expect(email).toContain(rule);
    }
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/only the two copies Bram sent/);
    expect(finding.prompt).toMatch(/never try any password, token or key/);
  });
});

describe("the settings file", () => {
  it("has nine lines, five not really protected: two encoded, two weak ciphers, one key kept with what it locks", () => {
    expect(settings.lines).toHaveLength(9);
    expect(settings.lines.map((l) => l.time)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8", "9"]);
    const by = (r: string) => settings.lines.filter((l) => l.rule === r).map((l) => l.time);
    expect(by("Only encoded")).toEqual(["2", "5"]);
    expect(by("Weak cipher")).toEqual(["6", "7"]);
    expect(by("Key stored with it")).toEqual(["9"]);
  });
  it("line 2 really is base64 of what its note says, with no = to give it away", () => {
    expect(value(2)).toMatch(/^[A-Za-z0-9+/]+$/);
    expect(fromBase64(value(2))).toBe("copperleaf-courier:Petal-Route-47");
    expect(line(2).note).toContain("copperleaf-courier:Petal-Route-47");
  });
  it("line 5 really is hex of what its note says", () => {
    expect(value(5)).toMatch(/^[0-9a-f]+$/);
    expect(fromHex(value(5))).toBe("sms-gateway:Fern-Lamp-22");
    expect(line(5).note).toContain("sms-gateway:Fern-Lamp-22");
  });
  it("line 6 really is ROT13 of what its note says", () => {
    expect(rot(value(6), 13)).toBe("Staff wifi: Tilly-Stars-19");
    expect(line(6).note).toContain("Staff wifi: Tilly-Stars-19");
  });
  it("the fine lines are a bcrypt hash, a 64-hex checksum and a key in the key manager", () => {
    expect(value(3)).toMatch(/^\$2b\$12\$[./A-Za-z0-9]{53}$/);
    expect(value(3)).toHaveLength(60);
    expect(value(4)).toMatch(/^[0-9a-f]{64}$/);
    expect(line(8).text).toMatch(/key held in the key manager/);
    expect(line(9).text).toMatch(/same folder/);
  });
  it("leaves the reveal something to show: no hint names a line that is not protected", () => {
    for (const h of settings.hints) expect(h).not.toMatch(/courier|SMS|staff note|gift|loyalty|line \d|base64|hex|ROT13|only encoded|weak cipher|key stored/i);
  });
  it("names each recovered credential only where it was read", () => {
    for (const secret of ["Petal-Route-47", "Fern-Lamp-22", "Tilly-Stars-19"]) {
      const where = copy.filter((t) => t.includes(secret));
      expect(where.length, secret).toBe(1);
    }
  });
});

describe("the gift messages", () => {
  it("are turned into the stored words by a shift of 3, and nothing else", () => {
    const docs = shift.docs.flatMap((d) => d.lines).join("\n");
    expect(docs).toContain("ENJOY THE TULIPS");
    expect(docs).toContain(`T-1001 · gift message, as stored: ${rot("ENJOY THE TULIPS", 3)}`);
    expect(docs).toContain(`T-1002 · gift message, as stored: ${rot("SEE YOU AT THE SHOP", 3)}`);
    // One source holds both, so they can be read together (UAT sheet 14).
    expect(shift.docs.some((d) => d.lines.includes("ENJOY THE TULIPS") && d.lines.includes(rot("ENJOY THE TULIPS", 3)))).toBe(true);
    expect(shift.solved).toContain("SEE YOU AT THE SHOP");
    expect(markAnswer(shift, "3")).toEqual({ state: "right" });
    expect(markAnswer(shift, "Three places.")).toEqual({ state: "right" });
    for (const n of ["23", "-3", "13", "rot13"]) expect(markAnswer(shift, n).state, n).toBe("near");
  });
  it("the shift the copy states is the one in the data", () => {
    for (const t of copy) for (const m of t.matchAll(/moves each letter (\d+)/g)) expect(m[1]).toBe("3");
  });
});

describe("the tools", () => {
  it("encrypt what is needed back, hash what is only checked, leave what is public", () => {
    const where = (re: RegExp) => tools.items.find((i) => re.test(i.label))?.bucket;
    expect(where(/courier API token/)).toBe("in");
    expect(where(/SMS gateway key/)).toBe("in");
    expect(where(/Gift messages/)).toBe("in");
    expect(where(/admin password/)).toBe("out");
    expect(where(/shop tablet/)).toBe("out");
    expect(where(/checksum/)).toBe("ask");
    expect(where(/shop's name/)).toBe("ask");
  });
});

describe("the finding", () => {
  it("reports each value as the copies showed it", () => {
    expect(right(0)).toMatch(/only encoded, as base64 and hex/);
    expect(right(1)).toMatch(/moves each letter 3 places/);
    expect(right(1)).toMatch(/ROT13/);
    expect(right(2)).toMatch(/AES-256, a strong algorithm, but their key/);
  });
  it("asks for every readable secret to be changed, and says nothing was tried", () => {
    expect(right(3)).toMatch(/Change the courier token, SMS key, loyalty key and staff wifi password now/);
    expect(right(3)).toMatch(/as the card vault does/);
    expect(right(3)).toMatch(/Lock the loyalty exports again with the new key/);
    expect(right(4)).toMatch(/did not try any password, token or key/);
  });
  it("never claims a credential was used", () => {
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/we (used|signed in|logged in|checked .* works)/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["COURIER_API_TOKEN", "SMS_GATEWAY_KEY", "STAFF_NOTE", "GIFT_MESSAGES", "LOYALTY_EXPORT_KEY", "same folder", "3 places", "card vault"]) expect(recap, fact).toContain(fact);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 8 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["Encoding is not encryption", "Keyspace and brute force", "Hashing and encryption do different jobs", "Key management", "Never invent your own cipher"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Marisol", "Bram", "Ines"]).toContain(name);
  });
});
