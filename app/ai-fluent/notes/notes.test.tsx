import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }) }));

import { DEFAULT_FIRM, type Phase } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_LIST, getFluentModule } from "@/app/ai-fluent/manifests";
import { getModule, MODULE_LIST } from "@/app/ai-cleared/manifests";
import { groupByModule, MAX_NOTE_BODY, NOTES_EMPTY, plainText, type NoteRow } from "./notes";
import { CreateNote } from "./schemas";
import { learnScreenText, learnScreenTitle } from "./cardText";
import NotesList from "./NotesList";
import Player from "@/app/corporate-v2/player/Player";

/* AI Fluent notes (UAT 12-14, point 21): the pure parts and the markup. */

const t = (s: string) => s;
const note = (id: string, module: number | null, createdAt: string, over: Partial<NoteRow> = {}): NoteRow => ({ id, module, title: null, body: `note ${id}`, source: "typed", createdAt, updatedAt: createdAt, ...over });

describe("grouping", () => {
  it("newest first, in groups by module, the group with the newest note first", () => {
    const g = groupByModule([note("a", 3, "2026-12-14T09:00:00Z"), note("b", 4, "2026-12-14T11:00:00Z"), note("c", 3, "2026-12-14T12:00:00Z"), note("d", 4, "2026-12-14T10:00:00Z"), note("e", null, "2026-12-14T08:00:00Z")]);
    expect(g.map((x) => [x.module, x.notes.map((n) => n.id)])).toEqual([
      [3, ["c", "a"]],
      [4, ["b", "d"]],
      [null, ["e"]],
    ]);
  });
});

describe("plain text", () => {
  it("keeps words, new lines and tabs, drops other control characters", () => {
    expect(plainText("a\u0000b\r\nc\td\u001b")).toBe("ab\nc\td");
  });
  it("the schema trims, refuses empty, and caps the body", () => {
    expect(CreateNote.safeParse({ body: "  hi  " }).data?.body).toBe("hi");
    expect(CreateNote.safeParse({ body: " \n " }).success).toBe(false);
    expect(CreateNote.safeParse({ body: "x".repeat(MAX_NOTE_BODY + 1) }).success).toBe(false);
  });
});

describe("a Learn screen as a note", () => {
  const m4 = getFluentModule(4)!;
  const after = m4.learn[1];

  it("Module 4's Before/After: the After prompt and its structure lead, the Before follows", () => {
    if (after.kind !== "beforeAfter") throw new Error("Module 4 learn[1] is the Before/After");
    const text = learnScreenText(after, t, DEFAULT_FIRM);
    expect(learnScreenTitle(after, m4.title)).toBe("A summary for nobody, a summary for someone");
    expect(text).toContain(after.after.prompt);
    expect(text).toContain("Two decisions");
    expect(text).not.toContain("**");
    expect(text.indexOf(after.after.prompt)).toBeLessThan(text.indexOf(after.before.prompt));
  });

  it("a cards screen keeps every card, its detail and the closing note", () => {
    const L = getFluentModule(3)!.learn[2];
    if (L.kind !== "cards") throw new Error("Module 3 learn[2] is cards");
    const text = learnScreenText(L, t, DEFAULT_FIRM);
    for (const c of L.cards!) {
      expect(text).toContain(c.title);
      expect(text).toContain(c.detail!);
    }
    expect(text).toContain(L.note!);
  });

  it("every Fluent Learn screen fits in one note", () => {
    for (const m of FLUENT_MODULE_LIST) for (const L of getFluentModule(m.n)!.learn) expect(learnScreenText(L, t, DEFAULT_FIRM).length).toBeLessThanOrEqual(MAX_NOTE_BODY);
  });
});

describe("the list", () => {
  const html = renderToStaticMarkup(
    <NotesList
      notes={[note("a", 4, "2026-12-14T09:00:00Z", { title: "After structure", source: "card", body: "<script>alert(1)</script>\nLine two" })]}
      moduleTitles={{ 4: "Summarise" }}
      onUpdate={async () => true}
      onRemove={async () => true}
    />,
  );
  it("draws a note as text, never as HTML", () => {
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
  it("heads the group with the module, and offers edit and delete", () => {
    expect(html).toContain("Module 4: Summarise");
    expect(html).toContain("After structure");
    expect(html).toContain(">Edit</button>");
    expect(html).toContain(">Delete</button>");
    expect(html).toContain("From a Learn screen");
  });
});

describe("the player's top bar", () => {
  const render = (n: number, phase: Phase, cleared = false) =>
    renderToStaticMarkup(
      cleared ? (
        <Player manifest={getModule(1)!} track="general" firm={DEFAULT_FIRM} learnerName="Hannah" courseMap={MODULE_LIST.map((x) => ({ ...x, done: false }))} initialPhase={phase} live={false} />
      ) : (
        <Player manifest={getFluentModule(n)!} track="finance" firm={DEFAULT_FIRM} learnerName="Hannah" courseMap={FLUENT_MODULE_LIST.map((x) => ({ ...x, done: false }))} initialPhase={phase} live={false} />
      ),
    );

  it.each<Phase>(["learn", "practise", "prove"])("AI Fluent has Notes on %s", (phase) => {
    expect(render(4, phase)).toContain(">Notes</button>");
  });

  it("AI Cleared has no Notes", () => {
    expect(render(1, "learn", true)).not.toContain("Notes</button>");
  });

  it("the notes are closed until pressed, and an intro offers nothing to save", () => {
    const html = render(4, "learn");
    expect(html).not.toContain('role="dialog"');
    expect(html).not.toContain("Save to my notes");
  });

  it("the empty state reads as written", () => {
    expect(NOTES_EMPTY).toBe("Nothing saved yet. Write a note, or press Save to my notes on any key card.");
  });
});
