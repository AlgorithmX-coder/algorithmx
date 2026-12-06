import { describe, expect, it } from "vitest";
import { M08_TOKENS, runTransform } from "./module08";

const KINDS = ["b64", "rot13", "hex", "enc"] as const;
const all = Object.entries(M08_TOKENS);

describe("Module 8 decode-the-token instances", () => {
  it.each(all)("%s: the right button genuinely decodes to the login", (_name, tok) => {
    expect(runTransform(tok.answer, tok.token)).toBe(tok.plain);
  });

  it.each(all)("%s: every wrong button shows something other than the login", (_name, tok) => {
    for (const k of KINDS) {
      if (k === tok.answer) continue;
      const out = runTransform(k, tok.token);
      expect(out).not.toBe(tok.plain);
      expect(out).not.toContain(tok.plain);
    }
  });

  it("the learn stage stays the base64 admin token", () => {
    expect(M08_TOKENS.LEARN_TOKEN.answer).toBe("b64");
    expect(M08_TOKENS.LEARN_TOKEN.plain).toBe("admin:Sunf1sh!92");
  });

  it("drills and capstone vary the login and the encoding, with at least one hex and one ROT13", () => {
    const tokens = Object.values(M08_TOKENS);
    expect(new Set(tokens.map((t) => t.plain)).size).toBe(tokens.length);
    const answers = tokens.map((t) => t.answer);
    expect(answers).toContain("hex");
    expect(answers).toContain("rot13");
  });
});
