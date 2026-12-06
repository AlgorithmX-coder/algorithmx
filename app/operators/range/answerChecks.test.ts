import { describe, expect, it } from "vitest";
import { dorkVerdict } from "./answerChecks";

describe("Module 2 dork search", () => {
  it("passes only the env file type", () => {
    for (const q of ["calderafreight filetype:env password", "filetype:env oakline", "sableline ext:env", "filetype:.env sableline", "FILETYPE:ENV caldera"]) {
      expect(dorkVerdict(q).ok, q).toBe(true);
    }
  });

  it("gives every other listed file type its own nothing-useful result", () => {
    const seen = new Set<string>();
    for (const t of ["pdf", "sql", "log", "bak", "xls", "conf"]) {
      const v = dorkVerdict(`filetype:${t} Caldera`);
      expect(v.ok, t).toBe(false);
      if (!v.ok) { expect(v.text).not.toMatch(/Try a search operator/); seen.add(v.text); }
    }
    expect(seen.size).toBe(6);
    const pdf = dorkVerdict("filetype:pdf Caldera");
    expect(pdf.ok === false && pdf.text.startsWith("2 results: a brochure and a price list.")).toBe(true);
  });

  it("keeps the general nudge when there is no file-type operator", () => {
    for (const q of ["caldera password", "calderafreight .env", "site:calderafreight.range"]) {
      const v = dorkVerdict(q);
      expect(v.ok === false && /Try a search operator/.test(v.text), q).toBe(true);
    }
  });

  it("handles an unlisted file type", () => {
    const v = dorkVerdict("filetype:docx caldera");
    expect(v.ok === false && v.text.startsWith("No results for that file type")).toBe(true);
  });
});
