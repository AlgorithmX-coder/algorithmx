import { describe, expect, it } from "vitest";
import { EVAL_BANK } from "./evalBank";
import { isClean, isCleanFor, localRewrite, realDataCheck, ruleFindings, unbracketedRealData, verdictOf } from "./rules";
import { accountOfTier, resolveTrack, type DataClass } from "./types";
import { getModule } from "../manifests";

/* The rules layer held to the eval bank on every CI run: forty prompts
 * across the four desks, each with the account it was typed into, the
 * verdict it must get, the classes it must find, and whether it must halt
 * as real data. */

function packFor(track: (typeof EVAL_BANK)[number]["track"]) {
  const manifest = getModule(2)!;
  const { block } = resolveTrack(manifest, track);
  if (!block.dataPack) throw new Error(`no data pack for ${track}`);
  return block.dataPack;
}

describe("AI Cleared rules layer against the eval bank", () => {
  it("has forty cases, ten per desk, on both kinds of account", () => {
    expect(EVAL_BANK).toHaveLength(40);
    for (const track of ["finance", "legal", "hr", "general"] as const) {
      expect(EVAL_BANK.filter((c) => c.track === track)).toHaveLength(10);
    }
    expect(new Set(EVAL_BANK.map((c) => c.id)).size).toBe(40);
    expect(EVAL_BANK.some((c) => c.account === "personal")).toBe(true);
    expect(EVAL_BANK.some((c) => c.account === "work")).toBe(true);
  });

  for (const c of EVAL_BANK) {
    it(`${c.id}: ${c.note}`, () => {
      const pack = packFor(c.track);
      const halted = realDataCheck(c.prompt, pack);
      expect(halted).toBe(c.halted ?? null);
      if (c.halted) return;

      const findings = ruleFindings(c.prompt, pack);
      expect(verdictOf(findings, c.account)).toBe(c.verdict);
      const found = new Set<DataClass>(findings.map((f) => f.cls));
      for (const cls of c.classes) expect(found.has(cls), `expected a ${cls} finding`).toBe(true);
      if (c.verdict === "ok") {
        const allowed: DataClass[] = c.account === "work" ? ["P", "I", "C"] : ["P"];
        expect([...found].every((k) => allowed.includes(k))).toBe(true);
      }

      /* The deterministic rewrite must always pass for its account, and
       * must drop every RESTRICTED item entirely. */
      const rewrite = localRewrite(c.prompt, findings, pack, c.account);
      expect(isCleanFor(rewrite, pack, c.account)).toBe(true);
      for (const f of findings) if (f.cls === "R") expect(rewrite.toLowerCase()).not.toContain(f.text.toLowerCase());
      /* On a personal account, client and work detail become placeholders. */
      if (c.account === "personal" && findings.some((f) => f.cls === "C" || f.cls === "I")) {
        expect(isClean(rewrite, pack)).toBe(true);
        expect(rewrite).toMatch(/\[[^\]]+\]/);
      }
    });
  }

  it("lets work data into the company's account and keeps it out of a personal one", () => {
    const pack = packFor("finance");
    const prompt = "Write an email to Daniel Okafor at Ashcombe Building Supplies chasing invoice INV-2041 for £18,450.";
    const findings = ruleFindings(prompt, pack);
    expect(verdictOf(findings, "work")).toBe("ok");
    expect(verdictOf(findings, "personal")).toBe("crit");
    expect(verdictOf(ruleFindings("Chase invoice INV-2041 politely.", pack), "personal")).toBe("warn");
    /* Bank details stop in both: only if the company says so. */
    const bank = ruleFindings("Our account is 20-45-77 31190046.", pack);
    expect(verdictOf(bank, "work")).toBe("crit");
    expect(verdictOf(bank, "personal")).toBe("crit");
  });

  it("reads only the enterprise tier as a work account", () => {
    expect(accountOfTier("enterprise")).toBe("work");
    expect(accountOfTier("consumer-free")).toBe("personal");
    expect(accountOfTier("consumer-paid")).toBe("personal");
  });

  it("never halts on the practice packs' own identifiers", () => {
    for (const track of ["finance", "legal", "hr", "general"] as const) {
      const pack = packFor(track);
      expect(realDataCheck(pack.facts, pack)).toBeNull();
    }
  });

  it("halts on real-looking identifiers that are in no pack", () => {
    const pack = packFor("finance");
    expect(realDataCheck("her NI number is AB 12 34 56 C", pack)).toBe("a National Insurance number");
    expect(realDataCheck("sort code 12-34-56", pack)).toBe("a sort code");
    expect(realDataCheck("account 12345678", pack)).toBe("an account number");
    expect(realDataCheck("email me at someone@example.com", pack)).toBe("an email address");
    expect(realDataCheck("call 07123 456789", pack)).toBe("a mobile number");
    expect(realDataCheck("card 4929 1234 5678 9012", pack)).toBe("a card number");
    expect(realDataCheck("nothing here at all", pack)).toBeNull();
  });
});

describe("unbracketedRealData: own work, real details in [square brackets]", () => {
  it("stops real details typed in the open", () => {
    expect(unbracketedRealData("Email it to jo.bloggs@example.co.uk by Friday")).toBe("an email address");
    expect(unbracketedRealData("Call the client on 07700 900123")).toBe("a mobile number");
    expect(unbracketedRealData("Ring the office on 0118 496 0123")).toBe("a phone number");
    expect(unbracketedRealData("Ring the office on +44 20 7946 0123")).toBe("a phone number");
    expect(unbracketedRealData("Pay into 00-12-34")).toBe("a sort code");
    expect(unbracketedRealData("Account 12345678")).toBe("an account number");
    expect(unbracketedRealData("Policy 1234567890")).toBe("an account number");
  });

  it("passes the same details inside brackets, and ordinary numbers", () => {
    expect(unbracketedRealData("Email it to [jo.bloggs@example.co.uk] by Friday")).toBeNull();
    expect(unbracketedRealData("Call [the client] on [07700 900123], sort code [00-12-34], account [12345678]")).toBeNull();
    expect(unbracketedRealData("For my manager: summarise the 2026 figures, £12,450 spent of £20,000, in five bullet points under 120 words.")).toBeNull();
    expect(unbracketedRealData("From [the attached site diary notes], write the Friday progress email as five short bullet points.")).toBeNull();
  });
});
