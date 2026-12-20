import { beforeEach, describe, expect, it, vi } from "vitest";

/* The certificate email's "You completed ..." line: AI Fluent edition 2
 * says what was completed; every other course and edition is word for
 * word what it was. */

const sent = vi.hoisted(() => [] as { subject: string; html: string; text: string }[]);
vi.mock("@/app/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/app/lib/resend", () => ({ sendEmail: vi.fn(async (m: { subject: string; html: string; text: string }) => { sent.push(m); return { id: "e" }; }) }));

import { emailCertificate } from "./aiClearedCertificate";

const base = { to: "learner@example.com", holder: "Priya Shah", firm: "Northfield Supplies", serial: "AXF-TEST", expiresAt: new Date("2027-12-02T09:00:00Z"), origin: "https://x" };

describe("certificate email", () => {
  beforeEach(() => { sent.length = 0; });

  for (const edition of [1, null, undefined]) {
    it(`AI Fluent edition ${String(edition)}: every module, as before`, async () => {
      await emailCertificate({ ...base, course: "ai-fluent", edition });
      expect(sent[0].text).toContain("\n\nYou completed every module of AI Fluent at Northfield Supplies.\nSerial: AXF-TEST\n");
      expect(sent[0].html).toContain(">You completed every module of AI Fluent at Northfield Supplies. Your certificate is ready to download");
    });
  }

  it("AI Fluent edition 2: the core, the chosen modules and the final assessment, never every module", async () => {
    await emailCertificate({ ...base, course: "ai-fluent", edition: 2 });
    const line = "You completed AI Fluent at Northfield Supplies: the core modules, the modules you chose, and the final assessment.";
    expect(sent[0].text).toContain(`\n\n${line}\nSerial:`);
    expect(sent[0].html).toContain(`>${line} Your certificate is ready to download`);
    expect(sent[0].text + sent[0].html).not.toContain("every module");
  });

  it("an individual learner (no firm) on edition 2 names no workplace", async () => {
    await emailCertificate({ ...base, firm: "", course: "ai-fluent", edition: 2 });
    expect(sent[0].text).toContain("You completed AI Fluent: the core modules");
  });

  for (const course of ["ai-cleared", "cyber-awareness"] as const) {
    it(`${course}: unchanged, whatever edition is passed`, async () => {
      await emailCertificate({ ...base, course, edition: 2 });
      expect(sent[0].text).toMatch(/\n\nYou completed every module of [^\n]+ at Northfield Supplies\.\nSerial:/);
    });
  }
});
