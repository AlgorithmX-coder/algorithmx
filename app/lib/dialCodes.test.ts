import { describe, expect, it } from "vitest";
import { DIAL_COUNTRIES, PHONE_MAX, PHONE_RE, dialCountry, dialOptionLabel, guessDialIso, joinPhone } from "./dialCodes";

describe("dial codes", () => {
  it("lists the United Kingdom first, then everything else A to Z", () => {
    expect(DIAL_COUNTRIES[0]).toEqual({ iso: "GB", name: "United Kingdom", dial: "+44" });
    const rest = DIAL_COUNTRIES.slice(1).map((c) => c.name);
    const sorted = [...rest].sort((a, b) => a.localeCompare(b, "en-GB", { sensitivity: "base" }));
    expect(rest).toEqual(sorted);
    expect(rest).not.toContain("United Kingdom");
    expect(DIAL_COUNTRIES.length).toBeGreaterThan(200);
  });

  it("has every country once, each with a + code of digits", () => {
    const isos = DIAL_COUNTRIES.map((c) => c.iso);
    const names = DIAL_COUNTRIES.map((c) => c.name);
    expect(new Set(isos).size).toBe(isos.length);
    expect(new Set(names).size).toBe(names.length);
    for (const c of DIAL_COUNTRIES) {
      expect(c.iso).toMatch(/^[A-Z]{2}$/);
      expect(c.dial).toMatch(/^\+[1-9]\d{0,3}$/);
    }
  });

  it("labels an option the way the picker shows it", () => {
    expect(dialOptionLabel(dialCountry("GB"))).toBe("United Kingdom (+44)");
    expect(dialOptionLabel(dialCountry("US"))).toBe("United States (+1)");
    expect(dialCountry("nowhere").iso).toBe("GB");
  });
});

describe("joinPhone", () => {
  it("puts the code first and drops the national leading 0", () => {
    expect(joinPhone("+44", "07700 900123")).toBe("+44 7700 900123");
    expect(joinPhone("+44", "7700 900123")).toBe("+44 7700 900123");
    expect(joinPhone("+44", "(0)7700 900123")).toBe("+44 7700 900123");
    expect(joinPhone("+44", "  07700   900123 ")).toBe("+44 7700 900123");
  });

  it("keeps the 0 where the number needs it (Italy)", () => {
    expect(joinPhone("+39", "06 1234 5678")).toBe("+39 06 1234 5678");
  });

  it("lets a number typed in full international form win over the picker", () => {
    expect(joinPhone("+1", "+44 7700 900123")).toBe("+44 7700 900123");
    expect(joinPhone("+1", "0044 7700 900123")).toBe("+44 7700 900123");
  });

  it("gives nothing for nothing", () => {
    expect(joinPhone("+44", "")).toBe("");
    expect(joinPhone("+44", "   ")).toBe("");
  });

  it("makes strings the routes accept, inside the stored limit", () => {
    const joined = joinPhone("+998", "0".repeat(1) + "9".repeat(24));
    expect(joined.length).toBeLessThanOrEqual(PHONE_MAX);
    expect(PHONE_RE.test(joinPhone("+44", "07700 900123"))).toBe(true);
    expect(PHONE_RE.test(joinPhone("+44", "123"))).toBe(false);
  });
});

describe("guessDialIso", () => {
  it("trusts the time zone first", () => {
    expect(guessDialIso({ timeZone: "Europe/London", languages: ["en-US"] })).toBe("GB");
    expect(guessDialIso({ timeZone: "Asia/Dubai", languages: ["en-GB"] })).toBe("AE");
  });

  it("falls back to the language's region", () => {
    expect(guessDialIso({ timeZone: "Etc/UTC", languages: ["fr-FR"] })).toBe("FR");
    expect(guessDialIso({ languages: ["en", "de-DE"] })).toBe("DE");
    expect(guessDialIso({ languages: ["zh-Hant-HK"] })).toBe("HK");
    expect(guessDialIso({ languages: ["en-UK"] })).toBe("GB");
  });

  it("falls back to the United Kingdom", () => {
    expect(guessDialIso({})).toBe("GB");
    expect(guessDialIso({ timeZone: "Etc/UTC", languages: ["en"] })).toBe("GB");
  });
});
