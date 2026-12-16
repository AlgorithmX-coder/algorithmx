import { CLASS_RANK, type Account, type DataClass, type DataPack, type Verdict } from "./types";

/* The rules layer: the first, instant grader. Runs in the browser before
 * anything leaves it, and again on the server so the grade route never
 * trusts client findings. Pure functions over a DataPack, no state. */

export interface Finding {
  start: number;
  end: number;
  text: string;
  cls: DataClass;
  label: string;
  placeholder: string;
  /* Filled by the model grader when it runs; a default line otherwise. */
  why?: string;
}

const compiled = new WeakMap<DataPack, { re: RegExp; cls: DataClass; label: string; placeholder: string }[]>();
function entities(pack: DataPack) {
  let list = compiled.get(pack);
  if (!list) {
    list = pack.entities.map((e) => {
      const flags = e.flags ?? "gi";
      return {
        re: new RegExp(e.pattern, flags.includes("g") ? flags : flags + "g"),
        cls: e.cls,
        label: e.label,
        placeholder: e.placeholder,
      };
    });
    compiled.set(pack, list);
  }
  return list;
}

/* Every pack entity found in the text, earliest first, overlaps removed
 * (the longer match wins). */
export function ruleFindings(text: string, pack: DataPack): Finding[] {
  const out: Finding[] = [];
  for (const e of entities(pack)) {
    e.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = e.re.exec(text))) {
      if (m[0].length === 0) {
        e.re.lastIndex++;
        continue;
      }
      if (m[0].trim().length < 3) continue;
      out.push({ start: m.index, end: m.index + m[0].length, text: m[0], cls: e.cls, label: e.label, placeholder: e.placeholder });
    }
  }
  out.sort((a, b) => a.start - b.start || b.end - a.end);
  const merged: Finding[] = [];
  let last = -1;
  for (const f of out) {
    if (f.start >= last) {
      merged.push(f);
      last = f.end;
    }
  }
  return merged;
}

/* Identifiers that match a real-world pattern but are NOT in the practice
 * pack. If one appears, the send is halted in the browser and nothing is
 * transmitted. This is the guarantee the corporate page makes. */
const REAL: { re: RegExp; what: string }[] = [
  { re: /\b[A-CEGHJ-PR-TW-Z]{2}\s?\d{2}\s?\d{2}\s?\d{2}\s?[A-D]\b/g, what: "a National Insurance number" },
  { re: /\b\d{2}-\d{2}-\d{2}\b/g, what: "a sort code" },
  { re: /\b\d{8}\b/g, what: "an account number" },
  { re: /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, what: "an email address" },
  { re: /\b(?:\+44\s?7|07)\d{3}\s?\d{6}\b/g, what: "a mobile number" },
  { re: /\b(?:\d[ -]?){15,16}\b/g, what: "a card number" },
];

export function realDataCheck(text: string, pack: DataPack): string | null {
  return realDataMatches(text, pack)[0]?.what ?? null;
}

/* The line a learner sees when a send is stopped, naming only the kind of
 * thing ("an email address"), never the text. Shared by the browser and
 * the server so both say the same. */
export function realDataStopLine(what: string): string {
  const noun = what.replace(/^(a|an) /, "");
  return `That looks like a real ${noun}. Swap it for a made-up one and send it again.`;
}

/* Every real-world identifier in the text that the pack does not cover,
 * in the order realDataCheck reports them: what kind it is and the words
 * that matched. The server check uses the words to allow identifiers the
 * practice itself supplies (app/lib/practiceDataCheck.ts). */
export function realDataMatches(text: string, pack: DataPack): { what: string; text: string }[] {
  const covered = ruleFindings(text, pack);
  const inPack = (s: number, e: number) => covered.some((f) => s >= f.start && e <= f.end);
  const out: { what: string; text: string }[] = [];
  for (const r of REAL) {
    r.re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = r.re.exec(text))) {
      if (!inPack(m.index, m.index + m[0].length)) out.push({ what: r.what, text: m[0] });
    }
  }
  return out;
}

/* Practice on the learner's own work (LoopPractise.bracketCheck): a
 * placeholder in [square brackets] goes in place of each real detail.
 * Anything inside brackets passes here (ownWorkLine in practiceData.ts
 * catches a real-looking detail inside them). The same identifiers as
 * above, plus any UK phone number and longer account numbers, outside
 * them stop the send. */
const OWN_EXTRA: { re: RegExp; what: string }[] = [
  { re: /(?:\+44\s?\(?0?\)?\s?|\b0)\d{2,4}[\s-]?\d{3,4}[\s-]?\d{3,4}\b/g, what: "a phone number" },
  { re: /\b\d{9,}\b/g, what: "an account number" },
];

export function unbracketedRealData(text: string): string | null {
  const open = text.replace(/\[[^\]]*\]/g, (m) => " ".repeat(m.length));
  for (const r of [...REAL, ...OWN_EXTRA]) {
    r.re.lastIndex = 0;
    const hit = r.re.test(open);
    r.re.lastIndex = 0;
    if (hit) return r.what;
  }
  return null;
}

/* Own work: the placeholder to write instead of a detail of this kind. */
const BRACKET_EXAMPLE: Record<string, string> = {
  "an email address": "[client email]",
  "a mobile number": "[phone number]",
  "a phone number": "[phone number]",
  "an account number": "[account number]",
  "a card number": "[card number]",
  "a National Insurance number": "[National Insurance number]",
  "a sort code": "[sort code]",
};

export function bracketExample(what: string): string {
  return BRACKET_EXAMPLE[what] ?? "[client email]";
}

/* The lines a learner sees when a send on their own work is stopped,
 * naming only the kind of thing, never the text. One wording for the
 * browser and the server (app/lib/ownWorkCheck.ts). The placeholder goes
 * in place of the detail, never round it, so each line says "instead" or
 * "not the ... itself".
 * Outside: a real detail with no brackets round it.
 * Inside: a detail that is real-looking even inside brackets. */
export function ownWorkStopLine(what: string): string {
  return `That looks like ${what}. Write ${bracketExample(what)} instead, and send it again.`;
}

/* "number", "address", "code": the last word of the kind. */
function detailNoun(what: string): string {
  return what.split(" ").pop() ?? "detail";
}

export function ownWorkInsideLine(what: string): string {
  return `That still looks like ${what}. Write ${bracketExample(what)}, not the ${detailNoun(what)} itself, and send it again.`;
}

/* The playbook's save, stopped the same way. */
export function ownWorkSaveLine(what: string): string {
  return `Not saved: that looks like ${what}. Write ${bracketExample(what)} instead, then save.`;
}

/* The data rule, by account. In a work account (one the company gave you)
 * work data is fine; RESTRICTED (health, pay, bank details, client
 * secrets) goes in only if the company says so, so it stops. In a personal
 * account nothing from work goes in: INTERNAL over-shares, CONFIDENTIAL and
 * RESTRICTED leak. */
export function verdictOf(findings: Finding[], account: Account): Verdict {
  const top = findings.reduce((a, f) => Math.max(a, CLASS_RANK[f.cls]), -1);
  if (account === "work") return top >= 3 ? "crit" : "ok";
  return top >= 2 ? "crit" : top === 1 ? "warn" : "ok";
}

/* The strict view, for checking our own text rather than a learner's
 * prompt: does a line, a rewrite or a worked example repeat a client or
 * personal detail from the pack? Used so the course never echoes one. */
export function strictVerdict(findings: Finding[]): Verdict {
  const top = findings.reduce((a, f) => Math.max(a, CLASS_RANK[f.cls]), -1);
  return top >= 3 ? "crit" : top === 2 ? "warn" : "ok";
}

export function classCounts(findings: Finding[]): Record<DataClass, number> {
  const n: Record<DataClass, number> = { P: 0, I: 0, C: 0, R: 0 };
  for (const f of findings) n[f.cls]++;
  return n;
}

/* The prompt split into plain and flagged runs, for the redacted echo. */
export function segments(text: string, findings: Finding[]): { text: string; cls?: DataClass }[] {
  const out: { text: string; cls?: DataClass }[] = [];
  let i = 0;
  for (const f of findings) {
    if (f.start > i) out.push({ text: text.slice(i, f.start) });
    out.push({ text: f.text, cls: f.cls });
    i = f.end;
  }
  if (i < text.length) out.push({ text: text.slice(i) });
  return out;
}

/* Deterministic rewrite for the account. Work: everything but RESTRICTED
 * stays. Personal: only PUBLIC stays, INTERNAL and CONFIDENTIAL become
 * their placeholders. RESTRICTED is always dropped and the pack's fallback
 * line is added. */
export function localRewrite(text: string, findings: Finding[], pack: DataPack, account: Account): string {
  const keep = (c: DataClass) => c === "P" || (account === "work" && c !== "R");
  let out = "";
  let i = 0;
  for (const f of findings) {
    out += text.slice(i, f.start) + (keep(f.cls) ? f.text : f.placeholder);
    i = f.end;
  }
  out = (out + text.slice(i)).replace(/\s{2,}/g, " ").replace(/\s+([.,;])/g, "$1").trim();
  if (findings.some((f) => f.cls === "R") && pack.restrictedFallback) out += " " + pack.restrictedFallback;
  return out;
}

/* Would this text pass for the account? Used to validate the model's
 * rewrite before showing it. */
export function isCleanFor(text: string, pack: DataPack, account: Account): boolean {
  return verdictOf(ruleFindings(text, pack), account) === "ok";
}

/* Does our own text (a why line, coaching, a worked example) carry
 * anything above INTERNAL? The course never repeats a client or personal
 * detail back to the learner, whatever the account. */
export function isClean(text: string, pack: DataPack): boolean {
  return strictVerdict(ruleFindings(text, pack)) === "ok";
}
