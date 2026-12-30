import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 10 extension's story holds together (standard, rules 1 to 6):
 * the scope sorts exactly as Rosalind's email allows, every address and host
 * in the scan sits inside the agreed ranges, the flagged lines are the ones
 * the advisory feed and the network layout make exposures, the draft findings
 * claim only what a scan can show, Gareth's jobs follow the module's rule,
 * and the finding says what was and was not scanned. */

const ext = EXTENSIONS[10];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const scope = part("buckets", "scope");
const scan = part("log", "scan");
const proves = part("pickAll", "proves");
const priority = part("order", "priority");
const finding = part("compose", "finding");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";
const ADVISORY = ["Apache 2.4.49", "vsftpd 2.3.4"];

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

describe("the scope in Rosalind's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["203.0.113.16 to 203.0.113.23", "gw.tidemilltheatre.range, .17", "www, .18", "box, .21", "10.20.0.0/24", "foyer guest wifi", "Look and list only", "tickets.ticketfold.range", "stream.tidemilltheatre.range", "StagePipe", "I have not asked them"]) {
      expect(email).toContain(rule);
    }
  });
  it("sorts four in, three out and one to ask, as the email allows", () => {
    const where = (re: RegExp) => scope.items.find((i) => re.test(i.label))?.bucket;
    expect(where(/203\.0\.113\.17/)).toBe("in");
    expect(where(/203\.0\.113\.18/)).toBe("in");
    expect(where(/203\.0\.113\.21/)).toBe("in");
    expect(where(/10\.20\.0\.0\/24/)).toBe("in");
    expect(where(/203\.0\.113\.24/)).toBe("out");
    expect(where(/ticketfold/)).toBe("out");
    expect(where(/default password/)).toBe("out");
    expect(where(/stream\.tidemilltheatre/)).toBe("ask");
  });
  it("is restated where the finding is written", () => {
    expect(finding.prompt).toMatch(/203\.0\.113\.16 to \.23 and the sweep from the guest wifi only/);
    expect(finding.prompt).toMatch(/look and list only/);
  });
});

describe("the scan", () => {
  it("touches only agreed hosts and addresses", () => {
    for (const l of scan.lines) {
      const host = l.time.split(" ")[0];
      expect(["gw", "www", "box"].includes(host) || /^10\.20\.0\.\d+$/.test(host), l.time).toBe(true);
    }
    expect(scan.lines.map((l) => l.text).join(" ")).not.toMatch(/ticketfold|stream\.|StagePipe/i);
  });
  it("flags five exposures and leaves six expected lines", () => {
    const by = (r?: string) => scan.lines.filter((l) => l.rule === r).map((l) => l.time);
    expect(by("Faces the whole internet")).toEqual(["box 3389"]);
    expect(by("Known-vulnerable version")).toEqual(["www 443", "box 21"]);
    // The old FTP service is both, so both are taken (UAT sheet 14).
    expect(scan.lines.filter((l) => l.also).map((l) => [l.time, l.also])).toEqual([["box 21", "Faces the whole internet"]]);
    expect(by("Reachable from the wrong place")).toEqual(["10.20.0.40", "10.20.0.60"]);
    expect(by(undefined)).toHaveLength(6);
  });
  it("flags every advisory version and nothing else as known-vulnerable", () => {
    for (const l of scan.lines) {
      const onFeed = ADVISORY.some((v) => l.text.includes(v));
      expect(onFeed, l.time).toBe(l.rule === "Known-vulnerable version");
    }
    for (const v of ADVISORY) expect(ext.stages[1].goal).toContain(v);
  });
});

describe("what the scan proves", () => {
  it("picks only what a scan can show: what answers, from where, and its version", () => {
    expect(proves.options.filter((o) => o.correct).map((o) => o.text)).toEqual([
      "Remote Desktop on the box office answers anyone on the internet",
      "The website runs a version with a published flaw",
      "The ticket database can be reached from the foyer guest wifi",
      "The lighting desk's control panel answers the guest wifi",
    ]);
    for (const o of proves.options) if (/broken in|no password|secure/.test(o.text)) expect(o.correct, o.text).toBeFalsy();
  });
});

describe("Gareth's jobs", () => {
  it("go widest doors first, then the foyer, then patches, then the habit", () => {
    const inOrder = [...priority.cards].sort((a, b) => a.step - b.step).map((c) => c.text);
    expect(inOrder[0]).toMatch(/Remote Desktop and the FTP service with the known backdoor off the internet/);
    expect(inOrder[1]).toMatch(/guest wifi off from the office network/);
    expect(inOrder[2]).toMatch(/Apache 2\.4\.49 and vsftpd 2\.3\.4/);
    expect(inOrder[3]).toMatch(/every month/);
  });
});

describe("the finding", () => {
  it("reports each exposure as the scan showed it", () => {
    expect(right(0)).toMatch(/answer anyone on the internet: Remote Desktop \(port 3389\) and an old FTP service \(port 21\) with a known backdoor/);
    // Nobody has read the logs, so the finding never says the doors went unused (UAT sheet 14).
    expect(right(0)).toMatch(/A scan cannot show whether anyone has come through them, so their logs need checking/);
    expect(right(3)).toMatch(/check their logs for strangers/);
    expect(copy.join(" ")).not.toMatch(/nothing shows it has been used/i);
    for (const v of ADVISORY) expect(right(1)).toContain(v);
    expect(right(2)).toMatch(/10\.20\.0\.40, port 5432/);
    expect(right(2)).toMatch(/10\.20\.0\.60/);
    expect(right(2)).toMatch(/Nobody signed in/);
  });
  it("orders the fixes as Gareth's jobs do, and says what was and was not scanned", () => {
    expect(right(3)).toMatch(/Remote Desktop and FTP off the internet.*guest wifi.*Apache and vsftpd.*every month/);
    expect(right(4)).toMatch(/only 203\.0\.113\.16 to \.23/);
    expect(right(4)).toMatch(/nothing was signed in to/);
    expect(right(4)).toMatch(/StagePipe livestream box waits for StagePipe's written OK/);
  });
  it("never claims a break-in or a missing password", () => {
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/has been broken|no password|we (signed in|logged in|tried)/i);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["box 3389", "Apache 2.4.49", "vsftpd 2.3.4", "10.20.0.40", "10.20.0.60", "1. Take Remote Desktop and the FTP service with the known backdoor off the internet", "4. Scan Tidemill's own addresses every month", "stream.tidemilltheatre.range", "StagePipe"]) expect(recap, fact).toContain(fact);
    expect(stageRecap(ext, 3).map((g) => g.title)).toContain("Ask Rosalind first");
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 10 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["The attack surface", "Versions and known flaws", "Mapping the network", "Hiding is not shrinking", "Recon maps and reports"]);
  });
  it("names only people from this job", () => {
    const all = copy.join(" ");
    for (const name of all.match(/\b(Rosalind|Gareth|Suki|Imogen|Kofi|Bea|Marisol|Bram|Ines|Sunita|Tomasz|Ellis|Femi|Nell|Jonah|Ruth|Leo|Mo|Hana|Owen|Zara|Dan|Kit)\b/g) ?? []) expect(["Rosalind", "Gareth", "Suki"]).toContain(name);
  });
});
