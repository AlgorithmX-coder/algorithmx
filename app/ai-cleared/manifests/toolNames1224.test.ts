import { describe, expect, it } from "vitest";
import { GENERIC_FIRM, TOOLS, TRACKS, fill, forCopilot, resolveTrack, type Tool, type Track } from "../engine/types";
import { MODULE_1 } from "./module1";
import { MODULE_3 } from "./module3";
import { MODULE_4 } from "./module4";
import { ADDON_CUSTOMERS } from "./addonCustomers";
import { ADDON_MONEY } from "./addonMoney";

/* UAT 12-24 rows 9, 14, 18 and 44: these screens name the learner's tool. */
const read = (m: unknown, tool: Tool) => fill(JSON.stringify(m), { firm: GENERIC_FIRM, tool });

describe("forCopilot", () => {
  it("keeps a source for Copilot learners and empties its label for everyone else", () => {
    const src = forCopilot({ label: "Microsoft Support", href: "https://support.microsoft.com" });
    expect(src.href).toBe("https://support.microsoft.com");
    expect(fill(src.label, { firm: GENERIC_FIRM, tool: "copilot" })).toBe("Microsoft Support");
    for (const tool of ["chatgpt", "gemini", "claude"] as const) {
      expect(fill(src.label, { firm: GENERIC_FIRM, tool })).toBe("");
    }
  });
});

describe("Module 1 Prove names the learner's tool (row 14)", () => {
  it("asks about an enterprise licence and a personal account for the tool chosen", () => {
    expect(read(MODULE_1, "claude")).toContain("enterprise licence for Claude");
    expect(read(MODULE_1, "claude")).toContain("personal Claude account would help a colleague");
    expect(read(MODULE_1, "gemini")).toContain("enterprise licence for Gemini");
  });
});

describe("Module 3 names the learner's tool (rows 9 and 14)", () => {
  it("says the learner's tool on a personal account in the Learn 4 note", () => {
    expect(read(MODULE_3, "chatgpt")).toContain("this is ChatGPT on a personal account");
    expect(read(MODULE_3, "copilot")).toContain("this is Copilot on a personal Microsoft account");
  });
  it("does not say Copilot on a personal Microsoft account to anyone else", () => {
    for (const tool of ["chatgpt", "gemini", "claude"] as const) {
      expect(read(MODULE_3, tool)).not.toContain("Copilot on a personal Microsoft account");
    }
  });
});

describe("Module 4 Learn 7 names the learner's tool (row 18)", () => {
  it.each(TOOLS)("heading names %s", (tool) => {
    const label = { copilot: "Copilot", chatgpt: "ChatGPT", gemini: "Gemini", claude: "Claude" }[tool];
    expect(read(MODULE_4, tool)).toContain(`${label} finds what your permissions allow.`);
  });
  it("only Copilot learners read 'You ask Copilot for last quarter's figures'", () => {
    expect(read(MODULE_4, "copilot")).toContain("You ask Copilot for last quarter's figures");
    expect(read(MODULE_4, "gemini")).toContain("You ask Gemini, connected to your company's files, for last quarter's figures");
  });
});

describe("Module 4 Prove's folder question names the learner's tool", () => {
  const prove = (track: Track, tool: Tool) => read(resolveTrack(MODULE_4, track).block.prove, tool);
  it.each(TRACKS)("only Copilot learners read Copilot on the %s desk", (track) => {
    for (const tool of ["chatgpt", "gemini", "claude"] as const) expect(prove(track, tool)).not.toContain("Copilot");
    expect(prove(track, "copilot")).toContain("Copilot");
  });
  it("names the chosen tool, connected to your company's files", () => {
    expect(prove("general", "claude")).toContain("Claude, connected to your company's files, shows you a folder called Board papers");
    expect(prove("general", "claude")).toContain("If Claude shows it to you, it is yours to read.");
    expect(prove("general", "copilot")).toContain("Copilot shows you a folder called Board papers");
    expect(prove("hr", "chatgpt")).toContain("ChatGPT, connected to your company's files, surfaces a folder of grievance files");
    expect(prove("legal", "chatgpt")).toContain("ChatGPT, connected to your company's files, surfaces a matter folder");
  });
});

describe("add-on 'What the maker says' names the learner's tool (row 44)", () => {
  it.each([ADDON_CUSTOMERS, ADDON_MONEY])("keeps Microsoft's words for Copilot only", (m) => {
    expect(read(m, "copilot")).toContain("Microsoft");
    const chatgpt = read(m, "chatgpt");
    expect(chatgpt).toContain("ChatGPT says so under the box where you type");
    expect(chatgpt).not.toMatch(/Microsoft|Copilot/);
  });
});
