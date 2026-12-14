import { describe, expect, it } from "vitest";
import { GENERIC_FIRM, TOOL_LABEL, TRACK_LABEL, fill, resolveTrack, type Tool, type Track } from "@/app/ai-cleared/engine/types";
import { getFluentModule } from "./manifests";

/* UAT 16 (12-14): every line a Fluent learner reads names the tool they
 * chose, and no other. This walks every string in every module, as each
 * desk sees it, fills it for each tool, and fails on another tool's name
 * or a slot left unfilled. Exempt: the fictional chat history the tools
 * draw (it is not in the manifests) and the tool picker (nor is that). */

const TOOLS = Object.keys(TOOL_LABEL) as Tool[];
const TRACKS = Object.keys(TRACK_LABEL) as Track[];

/* Keys whose values are never shown as words: ids, kinds, and data the
 * leak check reads. */
const SKIP = new Set(["id", "kind", "slug", "course", "dataPack", "icon", "tone", "tint", "app", "layout", "tool", "tier"]);

function strings(v: unknown, path: string, out: { path: string; s: string }[]): void {
  if (typeof v === "string") out.push({ path, s: v });
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, `${path}[${i}]`, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (!SKIP.has(k)) strings(x, path ? `${path}.${k}` : k, out);
  }
}

function learnerStrings(n: number, track: Track): { path: string; s: string }[] {
  const m = getFluentModule(n)!;
  const { block } = resolveTrack(m, track);
  const out: { path: string; s: string }[] = [];
  const { tracks: _tracks, ...rest } = m;
  void _tracks;
  strings(rest, `M${n}`, out);
  strings(block, `M${n}.${track}`, out);
  return out;
}

const NAME: Record<Tool, RegExp> = {
  copilot: /\bCopilot\b/,
  chatgpt: /\bChatGPT\b/,
  gemini: /\bGemini\b/,
  claude: /\bClaude\b/,
};

describe("tool-aware slots in fill", () => {
  const f = (s: string, tool: Tool, track?: Track) => fill(s, { firm: GENERIC_FIRM, tool, track });

  it("{{where.word}} is inside the app for Copilot, the tool by name otherwise", () => {
    expect(f("Draft it {{where.outlook}}, then fix it.", "copilot")).toBe("Draft it inside Outlook, then fix it.");
    expect(f("Draft it {{where.outlook}}, then fix it.", "claude")).toBe("Draft it in Claude, then fix it.");
    expect(f("{{where.teams}}, run it twice.", "gemini")).toBe("In Gemini, run it twice.");
  });

  it("{{copilot|A|B}} picks a side, and a slot inside B still fills", () => {
    const s = "{{copilot|Copilot already has the thread.|Attach the thread to {{tool}}.}} Then send.";
    expect(f(s, "copilot")).toBe("Copilot already has the thread. Then send.");
    expect(f(s, "chatgpt")).toBe("Attach the thread to ChatGPT. Then send.");
    expect(f("{{copilot|a|b}} and {{copilot|c|d}}", "gemini")).toBe("b and d");
  });

  it("{{desk}} is the learner's desk, and is left alone when no desk is given", () => {
    expect(f("Your desk: {{desk}}.", "chatgpt", "hr")).toBe("Your desk: HR and people.");
    expect(f("Your desk: {{desk}}.", "chatgpt")).toBe("Your desk: {{desk}}.");
  });

  it("leaves text without the new slots exactly as before", () => {
    const s = "Ask {{firm.contact}} before you paste it into {{tool}}.";
    expect(f(s, "copilot")).toBe("Ask your manager or IT team before you paste it into Copilot.");
  });
});

describe("Fluent wording follows the learner's tool (UAT 16)", () => {
  for (const tool of TOOLS) {
    it(`names only ${TOOL_LABEL[tool]}, on every desk, with no slot left`, () => {
      const bad = new Set<string>();
      for (let n = 1; n <= 9; n++) {
        for (const track of TRACKS) {
          for (const { path, s } of learnerStrings(n, track)) {
            const out = fill(s, { firm: GENERIC_FIRM, tool, track });
            for (const other of TOOLS) if (other !== tool && NAME[other].test(out)) bad.add(`${path} (${tool}): names ${TOOL_LABEL[other]}: "${out.slice(0, 160)}"`);
            if (out.includes("{{")) bad.add(`${path} (${tool}): unfilled slot: "${out.slice(0, 160)}"`);
          }
        }
      }
      expect([...bad]).toEqual([]);
    });
  }

  it("never says 'inside Word' (or Outlook, Excel, Teams) to a learner whose tool is in Edge", () => {
    const bad = new Set<string>();
    for (const tool of TOOLS.filter((x) => x !== "copilot")) {
      for (let n = 1; n <= 9; n++) {
        for (const track of TRACKS) {
          for (const { path, s } of learnerStrings(n, track)) {
            const out = fill(s, { firm: GENERIC_FIRM, tool, track });
            if (/\binside (Word|Outlook|Excel|Teams)\b/i.test(out)) bad.add(`${path} (${tool}): "${out.slice(0, 160)}"`);
          }
        }
      }
    }
    expect([...bad]).toEqual([]);
  });

  it("names the learner's own desk in the Module 9 intro", () => {
    for (const track of TRACKS) {
      const note = getFluentModule(9)!.learn[0];
      const text = note.kind === "intro" ? fill(note.note ?? "", { firm: GENERIC_FIRM, tool: "chatgpt", track }) : "";
      if (track !== "finance") expect(text, track).not.toMatch(/Finance/);
      expect(text, track).not.toContain("{{");
    }
  });
});
