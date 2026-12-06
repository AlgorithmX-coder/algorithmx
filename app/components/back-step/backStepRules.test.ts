import { describe, expect, it } from "vitest";
import { HOME, showsBackHome, tidy } from "./backStepRules";

describe("showsBackHome", () => {
  it.each([
    "/corporate", "/corporate/security", "/corporate/", "/schools", "/cyberheroes", "/cyberexplorers",
    "/ops", "/pro", "/desk-ready", "/ai-cleared", "/cyber-secured", "/privacy", "/terms",
  ])("%s shows the button", (p) => expect(showsBackHome(p)).toBe(true));

  it.each([
    "/", "/landing-v2", "/lesson/3", "/cyberhq", "/admin", "/schools/classes", "/schools/login", "/login",
    "/signup", "/password", "/pro/module01", "/pro/course", "/ai-cleared/m/2", "/desk-ready/m4", "/explorers",
    "/corporate/buy/thanks", "/organisations", "/dashboard",
  ])("%s does not", (p) => expect(showsBackHome(p)).toBe(false));
});

describe("HOME", () => {
  it("always goes to the homepage", () => expect(HOME).toEqual({ href: "/", label: "Back to home" }));
});

describe("tidy", () => {
  it("drops a trailing slash, a query and a hash, and keeps the homepage", () => {
    expect(tidy("/corporate/")).toBe("/corporate");
    expect(tidy("/corporate?ref=x#top")).toBe("/corporate");
    expect(tidy("/")).toBe("/");
  });
});
