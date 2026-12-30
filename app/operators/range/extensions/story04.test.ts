import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { markLog } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 4 extension's story holds together (standard, rules 1 to 6):
 * every time, code and count a part relies on is in the sign-in log the
 * learner reads, Owen's draft is judged exactly as the log says, every fix
 * the sort credits closes one weakness the log shows, and the finding and
 * the reflection say nothing the job did not show. */

const ext = EXTENSIONS[4];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const log = part("log", "log");
const proves = part("pickAll", "proves");
const fixes = part("buckets", "fixes");
const finding = part("compose", "finding");
const logText = log.lines.map((l) => `${l.time} ${l.text}`).join("\n");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";

/** Every string of copy in the extension. */
function allStrings(v: unknown): string[] {
  if (typeof v === "string") return [v];
  if (Array.isArray(v)) return v.flatMap(allStrings);
  if (v && typeof v === "object") return Object.values(v).flatMap(allStrings);
  return [];
}
const copy = allStrings({ stages: ext.stages, reflection: ext.reflection, debrief: ext.debrief, brief: ext.brief });

describe("the scope in Hana's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["staging.larkspurclimbing.range", "tester01 and tester02", "Do not sign in as anyone else", "stay off the live app", "10:00 to 10:45", "I have attached", "Owen"]) {
      expect(email).toContain(rule);
    }
  });
  it("attaches the log the first stage shows, for the same host and window", () => {
    expect(log.file).toContain("staging.larkspurclimbing.range");
    expect(log.window).toContain("10:00 to 10:45");
    expect(proves.docs?.[0].lines).toEqual(log.lines.map((l) => `${l.time}  ${l.text}`));
  });
});

describe("the sign-in log", () => {
  it("runs in time order inside the window", () => {
    const times = log.lines.map((l) => l.time);
    expect([...times].sort()).toEqual(times);
    expect(times[0]).toBe("10:00:00");
    expect(times[times.length - 1]).toBe("10:45:00");
  });
  it("shows six weaknesses on seven lines, every rule at least once, and each slip has a clue", () => {
    const slips = log.lines.filter((l) => l.rule);
    expect(slips).toHaveLength(7);
    expect(slips.filter((l) => l.together).map((l) => l.time)).toEqual(["10:31:02", "10:31:40"]);
    for (const r of log.rules) expect(slips.some((l) => l.rule === r), r).toBe(true);
    expect(slips.filter((l) => l.rule === "Tells real from fake").map((l) => l.time)).toEqual(["10:02:10", "10:02:31"]);
    for (const l of slips) expect(l.clue, l.time).toBeTruthy();
  });
  it("names only test accounts and fictional range hosts", () => {
    const emails = logText.match(/[a-z0-9.]+@[a-z0-9.]+/g) ?? [];
    for (const e of emails) expect(e).toMatch(/@larkspurclimbing\.range$/);
    expect(logText).not.toMatch(/@(?!larkspurclimbing\.range)/);
  });
  it("holds a cookie that really is the base64 it says it is", () => {
    const line = log.lines.find((l) => l.rule === "Session can be edited")?.text ?? "";
    const token = line.match(/edited to (\S+) \(/)?.[1] ?? "";
    expect(JSON.parse(Buffer.from(token, "base64").toString("utf8"))).toEqual({ user: "tester01", role: "staff" });
    expect(line).toContain('{"user":"tester01","role":"staff"}');
    expect(line).toMatch(/no signature/);
  });
  it("issues reset codes in order, one apart", () => {
    const codes = (logText.match(/RST-\d+/g) ?? []).map((c) => Number(c.slice(4)));
    expect(codes).toEqual([5520, 5521]);
  });
  it("accepts either reset code, or both, as the guessable reset code", () => {
    const at = (time: string) => String(log.lines.findIndex((l) => l.time === time));
    const others = Object.fromEntries(log.lines.flatMap((l, i) => (l.rule && !l.together ? [[String(i), l.rule]] : [])));
    const code = "Guessable reset code";
    expect(markLog(log.lines, { ...others, [at("10:31:02")]: code })).toMatchObject({ solved: true, wrongFlags: [], wrongRules: [], missed: 0 });
    expect(markLog(log.lines, { ...others, [at("10:31:40")]: code }).solved).toBe(true);
    expect(markLog(log.lines, { ...others, [at("10:31:02")]: code, [at("10:31:40")]: code }).solved).toBe(true);
    // Neither is one weakness missed, and the wrong name is still wrong.
    expect(markLog(log.lines, others)).toMatchObject({ solved: false, missed: 1 });
    expect(markLog(log.lines, { ...others, [at("10:31:02")]: "No second step" }).solved).toBe(false);
  });
  it("records no password found and no real member touched", () => {
    expect(log.lines.find((l) => l.time === "10:06:40")?.text).toMatch(/50 wrong passwords in 2 minutes/);
    expect(logText).not.toMatch(/signed in as tester02/);
  });
});

describe("every time, code and number the copy relies on", () => {
  it("is in the log", () => {
    for (const t of copy) {
      for (const time of t.match(/\b\d\d:\d\d:\d\d\b/g) ?? []) expect(log.lines.map((l) => l.time), `"${t.slice(0, 60)}" names ${time}`).toContain(time);
      for (const code of t.match(/RST-\d+/g) ?? []) expect(logText, code).toContain(code);
    }
    for (const t of copy.filter((x) => /\b50\b/.test(x))) expect(t, t).toMatch(/50 (wrong passwords|tries|in 2 minutes)/);
  });
});

describe("Owen's draft, judged against the log", () => {
  const said = (re: RegExp) => proves.options.find((o) => re.test(o.text));
  it("credits only what a log line shows", () => {
    expect(said(/plain text/)?.correct).toBeFalsy();
    expect(log.lines.find((l) => l.time === "10:15:02")?.text).toMatch(/bcrypt/);
    expect(said(/password was guessed/)?.correct).toBeFalsy();
    expect(proves.options.filter((o) => o.correct)).toHaveLength(5);
  });
  it("says seven, and has seven", () => {
    expect(proves.prompt).toMatch(/^Seven /);
    expect(proves.options).toHaveLength(7);
  });
});

describe("the fixes", () => {
  it("close five weaknesses, one per weakness named in the log", () => {
    expect(fixes.items.filter((i) => i.bucket === "in")).toHaveLength(log.rules.length);
    expect(fixes.items.filter((i) => i.bucket === "out")).toHaveLength(3);
    expect(fixes.items.filter((i) => i.bucket === "ask")).toHaveLength(2);
    expect(fixes.prompt).toMatch(/ten changes/);
    expect(fixes.items).toHaveLength(10);
  });
  it("leave part 2's answer for part 2: nothing in the sort says single use or an expiry", () => {
    for (const s of allStrings(fixes)) expect(s).not.toMatch(/used once|expir|10 minutes|old code/i);
    expect(part("pick", "reset").options.find((o) => o.correct)?.text).toBe("Used once, and expiring in 10 minutes");
  });
  it("say who works the check-code out, and that no secret is used", () => {
    expect(fixes.items.find((i) => /check-code/.test(i.label))).toMatchObject({ bucket: "out", label: expect.stringMatching(/browser works out.*no secret key/) });
  });
  it("and the finding names the same fix for each", () => {
    expect(right(0)).toMatch(/one reply for both/i);
    expect(right(2)).toMatch(/long random id/);
    expect(right(3)).toMatch(/used once, and expiring in 10 minutes/);
    for (const it2 of fixes.items.filter((i) => i.bucket === "in")) expect(it2.label.length).toBeGreaterThan(20);
  });
});

describe("the finding", () => {
  it("cites every weakness the log shows", () => {
    const text = finding.slots.map((_, i) => right(i)).join("\n");
    for (const l of log.lines.filter((x) => x.rule)) expect(text, l.time).toContain(l.text.match(/RST-\d+/)?.[0] ?? l.time);
  });
  it("says how the test ran, inside Hana's scope", () => {
    expect(right(4)).toContain("tester01 and tester02");
    expect(right(4)).toContain("10:00 to 10:45");
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["10:02:10", "10:02:31", "10:06:40", "10:12:18", "10:24:03", "RST-5521", "random id", "Used once"]) expect(recap, fact).toContain(fact);
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 4 idea", () => {
    expect(ext.reflection.map((q) => q.idea)).toEqual(["User enumeration", "Lockout and rate limits", "Multi-factor authentication", "Sessions", "Password reset"]);
  });
  it("names only people from this job", () => {
    const all = ext.reflection.flatMap((q) => [q.q, ...q.options.map((o) => o.text + " " + o.reason)]).join(" ");
    for (const name of all.match(/\b(Hana|Owen|Zara|Ravi|Kit|Ash|Megan|Nadia|Dan)\b/g) ?? []) expect(["Hana", "Owen", "Zara"]).toContain(name);
  });
});
