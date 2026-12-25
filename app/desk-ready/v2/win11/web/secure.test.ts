import { describe, expect, it } from "vitest";
import { answerMfa, distinctWordsIn, newMatchNumber, pwFacts, pwPrint, siteRefuses, wordsIn, type MfaPrompt } from "./secure";
import { ensureWeb, emptyWeb, readWeb, restoreWeb, resumeWeb } from "./webState";
import { ensure } from "../ensure";
import { northfieldFs, northfieldMail } from "../seed";

const ME = { first: "Jordan", last: "Miles", company: ["northfield", "supplies"] };

describe("password facts", () => {
  it("counts the words in three-word passwords, however they are joined", () => {
    expect(wordsIn("kettle cactus rowing")).toBe(3);
    expect(wordsIn("Kettle-Cactus-Rowing")).toBe(3);
    expect(wordsIn("KettleCactusRowing")).toBe(3);
    expect(wordsIn("kettle7cactus!rowing")).toBe(3);
  });
  it("counts a word used more than once once (any capitals)", () => {
    expect(distinctWordsIn("apple apple apple")).toBe(1);
    expect(distinctWordsIn("Apple APPLE pear")).toBe(2);
    expect(distinctWordsIn("AppleApplePear")).toBe(2);
    expect(distinctWordsIn("Kettle Cactus Rowing")).toBe(3);
    expect(pwFacts("apple apple apple", ME).distinct).toBe(1);
  });
  it("finds a name, the company, the word password, a season or a year, and reuse", () => {
    expect(pwFacts("Jordan123!", ME).name).toBe(true);
    expect(pwFacts("NorthField#1", ME).company).toBe(true);
    expect(pwFacts("P4ssw0rd!!", ME).passwordWord).toBe(true);
    expect(pwFacts("Summer-sunshine", ME).seasonYear).toBe(true);
    expect(pwFacts("bluebird2026", ME).seasonYear).toBe(true);
    expect(pwFacts("Desk-Start-48", ME, "desk-start-48").reused).toBe(true);
  });
  it("finds nothing wrong with three random words", () => {
    const f = pwFacts("Kettle Cactus Rowing", ME, "Desk-Start-48");
    expect(f).toEqual({ length: 20, words: 3, distinct: 3, name: false, company: false, passwordWord: false, seasonYear: false, reused: false });
  });
  it("keeps a fingerprint, never the password, and the same password gives the same print", () => {
    expect(pwPrint("Kettle Cactus Rowing")).toBe(pwPrint("Kettle Cactus Rowing"));
    expect(pwPrint("Kettle Cactus Rowing")).not.toBe(pwPrint("kettle cactus rowing"));
    expect(pwPrint("abc")).toMatch(/^[0-9a-f]{8}$/);
  });
  it("the site refuses only what a real site refuses", () => {
    expect(siteRefuses("", "")).toMatch(/Enter/);
    expect(siteRefuses("short", "short")).toMatch(/8 characters/);
    expect(siteRefuses("longenough", "longenougH")).toMatch(/match/);
    expect(siteRefuses("Jordan2026", "Jordan2026")).toBeNull();
  });
  it("the site refuses one word used over and over, as the lesson does", () => {
    expect(siteRefuses("apple apple apple", "apple apple apple")).toMatch(/same word more than once/);
    expect(siteRefuses("Apple apple APPLE", "Apple apple APPLE")).toMatch(/same word more than once/);
    expect(siteRefuses("AppleApplePear", "AppleApplePear")).toMatch(/same word more than once/);
    expect(siteRefuses("Kettle Cactus Rowing", "Kettle Cactus Rowing")).toBeNull();
    expect(siteRefuses("Kettle Kettle Cactus Rowing", "Kettle Kettle Cactus Rowing")).toBeNull();
    expect(siteRefuses("apple apple apple", "apple apple")).toMatch(/match/);
  });
});

describe("number matching", () => {
  const p: MfaPrompt = { id: "x", kind: "signin", number: 47, app: "Northfield Supplies", place: "Leicester" };
  it("approves only the number the screen shows", () => {
    expect(answerMfa(p, "yes", "47")).toBe("approved");
    expect(answerMfa(p, "yes", " 47 ")).toBe("approved");
    expect(answerMfa(p, "yes", "74")).toBe("wrongNumber");
    expect(answerMfa(p, "yes", "")).toBe("wrongNumber");
    expect(answerMfa(p, "no", "47")).toBe("denied");
  });
  it("makes a two-digit number, never the one before", () => {
    for (let i = 0; i < 300; i++) {
      const n = newMatchNumber(i * 13.7, 55);
      expect(n).toBeGreaterThanOrEqual(10);
      expect(n).toBeLessThanOrEqual(99);
      expect(n).not.toBe(55);
    }
  });
});

describe("the account and the phone on the remembered computer", () => {
  const acc = { print: pwPrint("Desk-Start-48"), mustChange: true };
  const ask: MfaPrompt = { id: "u1", kind: "unexpected", number: 63, app: "Northfield Supplies", place: "Unknown location", afterMs: 4000 };
  it("sets the account only when there is none, unless the step starts afresh", () => {
    const w1 = ensureWeb(emptyWeb(), { account: acc, phone: true });
    expect(w1.account).toEqual(acc);
    expect(w1.phone).toBe(true);
    const changed = { ...w1, account: { print: "aaaa0000", mustChange: false } };
    expect(ensureWeb(changed, resumeWeb({ account: acc, freshAccount: true })).account?.print).toBe("aaaa0000");
    expect(ensureWeb(changed, { account: acc, freshAccount: true }).account).toEqual(acc);
    expect(restoreWeb(changed, { account: acc }).account).toEqual(acc);
  });
  it("lays out the step's sign-in requests afresh, and keeps an answered one on a resume", () => {
    const w1 = ensureWeb(emptyWeb(), { mfa: [ask], freshMfa: true });
    expect(w1.mfa).toEqual([ask]);
    const answered = { ...w1, mfa: [{ ...ask, answer: "denied" as const, shown: true }] };
    expect(ensureWeb(answered, resumeWeb({ mfa: [ask], freshMfa: true })).mfa?.[0].answer).toBe("denied");
    expect(restoreWeb(answered, { mfa: [ask] }).mfa?.[0].answer).toBeUndefined();
  });
  it("reads them back from storage", () => {
    const w = readWeb({ v: 1, bookings: [], leave: [], balance: 0, teamLeave: [], account: acc, mfa: [ask], phone: true });
    expect(w.account).toEqual(acc);
    expect(w.mfa).toEqual([ask]);
    expect(w.phone).toBe(true);
    expect(readWeb({ v: 1, bookings: [], leave: [], balance: 0, teamLeave: [] }).account).toBeUndefined();
  });
  it("takes the phone off the desk when a later step does not ask for it", () => {
    const pc = ensure({ fs: northfieldFs(), mail: northfieldMail(0), web: emptyWeb() }, { web: { account: acc, phone: true } }, 0);
    expect(pc.web?.phone).toBe(true);
    expect(ensure(pc, { web: { account: acc, phone: true } }, 0).web?.phone).toBe(true);
    expect(ensure(pc, { contacts: [] }, 0).web?.phone).toBe(false);
    expect(ensure(pc, { web: { balance: 3 } }, 0).web?.phone).toBe(false);
  });
});
