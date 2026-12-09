import { describe, expect, it } from "vitest";
import { ACCOUNT_EXISTS_CODE, existingAccountNext, existingAccountSignIn } from "./existingAccount";

/* Where an existing account goes from a sign-up page (one account, every course). */

describe("existingAccountNext", () => {
  it("a callback wins", () => {
    expect(existingAccountNext("/purchase/cyberstart", "cyberexplorers", "/explorers", true)).toBe("/purchase/cyberstart");
    expect(existingAccountNext("/schools/join/abc", "cyberexplorers", "/explorers", false)).toBe("/schools/join/abc");
  });

  it("checkout shut: the course's own home, where requireCourse opens it", () => {
    expect(existingAccountNext(null, "cyberexplorers", "/explorers", false)).toBe("/explorers");
    expect(existingAccountNext(null, "cyberstart", "/operators/portfolio", false)).toBe("/operators/portfolio");
  });

  it("checkout open: the buy page for a consumer course", () => {
    expect(existingAccountNext(null, "cyberexplorers", "/explorers", true)).toBe("/purchase/cyberexplorers");
    expect(existingAccountNext(null, "ai-cleared", "/ai-cleared/course", true)).toBe("/purchase/ai-cleared");
  });

  it("workplace courses go to their own home while checkout is shut", () => {
    expect(existingAccountNext(null, "ai-cleared", "/ai-cleared/course", false)).toBe("/ai-cleared/course");
    expect(existingAccountNext(null, "ai-fluent", "/ai-fluent/course", false)).toBe("/ai-fluent/course");
    expect(existingAccountNext(null, "cyber-awareness", "/cyber-awareness/course", false)).toBe("/cyber-awareness/course");
  });

  it("no course: the home it was given, even with checkout open", () => {
    expect(existingAccountNext(null, null, "/cybersecurity", true)).toBe("/cybersecurity");
  });
});

describe("existingAccountSignIn", () => {
  it("carries the destination as an encoded callbackUrl", () => {
    expect(existingAccountSignIn("/ops/login", "/operators/portfolio")).toBe("/ops/login?callbackUrl=%2Foperators%2Fportfolio");
  });

  it("agrees with the route on the code", () => {
    expect(ACCOUNT_EXISTS_CODE).toBe("ACCOUNT_EXISTS");
  });
});
