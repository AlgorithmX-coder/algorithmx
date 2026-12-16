import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

/* The Player and the picker reach the AI tools; Gemini loads its typeface
 * through next/font, which only runs under Next, and the router needs the
 * app. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {}, refresh: () => {} }) }));

import { DEFAULT_FIRM } from "@/app/ai-cleared/engine/types";
import { LIBRARY, libraryModule, moduleNotes } from "./catalogue";
import { LIBRARY_MANIFESTS } from "@/app/ai-fluent/manifests/library";
import LibraryPicker from "@/app/ai-fluent/start/LibraryPicker";
import Player from "@/app/corporate-v2/player/Player";

/* A module written for one part of the UK (`nations`), or teaching a
 * feature not on every plan (`needs`), says so twice: as one quiet line on
 * its picker card, and on its first Learn screen. The wording lives only in
 * the catalogue. Modules without a note show nothing. */

const unescape = (h: string) => h.replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const noted = LIBRARY.filter((m) => moduleNotes(m).length > 0);

describe("module notes: where it was written for, and what it needs", () => {
  it("reads nations first, then needs, and nothing else", () => {
    expect(moduleNotes({ nations: "N.", needs: "P." })).toEqual(["N.", "P."]);
    expect(moduleNotes({ needs: "P." })).toEqual(["P."]);
    expect(moduleNotes({})).toEqual([]);
    expect(moduleNotes(null)).toEqual([]);
    for (const m of LIBRARY) expect(moduleNotes(m)).toEqual([m.nations, m.needs].filter(Boolean));
    expect(noted.length).toBeGreaterThan(5);
  });

  it("never promises scheduled tasks on a free plan (OpenAI's pages disagree; note 13, O5)", () => {
    const note = libraryModule(209)!.needs!;
    expect(note).toBe("Scheduled tasks depend on your plan: Copilot needs a paid licence and Claude a paid plan. OpenAI's pages disagree about ChatGPT's free plan, so check yours.");
    expect(note).not.toMatch(/free plan (has|keeps|gets|includes)|\b\d+ at a time|on (the|a|every) free plan/i);
  });

  it("shows every available module's note as one quiet line on its picker card, and none on the others", () => {
    const modules = LIBRARY.filter((m) => m.available);
    const html = unescape(
      renderToStaticMarkup(<LibraryPicker modules={modules} saved={{ tool: "copilot", toolPlan: "m365-copilot", picks: [] }} startAtWork editing={false} />),
    );
    const shown = modules.filter((m) => m.group !== "core" && m.group !== "finish");
    const withNote = shown.filter((m) => moduleNotes(m).length > 0);
    expect(withNote.length).toBeGreaterThan(0);
    for (const m of withNote) expect(html, String(m.n)).toContain(`<span class="lp-card-note">${moduleNotes(m).join(" ")}</span>`);
    expect(html.match(/class="lp-card-note"/g) ?? []).toHaveLength(withNote.length);
  });

  /* 20 s, not the 5 s default: this draws the first Learn screen of every module, which runs past 5 s when the
     whole suite loads a slow machine at once. Only this test is given more. */
  it("shows the note on the first Learn screen of every available module with one, and nothing on the others", () => {
    for (const [n, man] of Object.entries(LIBRARY_MANIFESTS)) {
      const html = unescape(
        renderToStaticMarkup(
          <Player manifest={man!} track="general" firm={DEFAULT_FIRM} learnerName="Hannah" courseMap={[]} initialPhase="learn" live={false} />,
        ),
      );
      const notes = moduleNotes(libraryModule(Number(n)));
      if (notes.length) expect(html, n).toContain(`<p class="cvp-coach-quiet">${notes.join(" ")}</p>`);
      else expect(html, n).not.toContain("cvp-coach-quiet");
    }
  }, 20_000);
});
