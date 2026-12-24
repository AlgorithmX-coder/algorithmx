import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {}, back: () => {} }) }));

import { DEFAULT_FIRM, type Phase } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "./manifests";
import Player from "@/app/corporate-v2/player/Player";
import { hasNotes, NOTES_EMPTY, NOTES_EMPTY_LEARN, notesUrl, savesEveryLearnScreen } from "@/app/ai-fluent/notes/notes";

/* UAT 12-22 (whole course, item 1): Cyber Awareness gets AI Fluent's notes,
 * the Notes drawer and Save to my notes, on its own enrolment. */

const render = (n: number, phase: Phase, learnAt?: number) =>
  renderToStaticMarkup(
    <Player
      manifest={getAwarenessModule(n)!}
      track="general"
      firm={DEFAULT_FIRM}
      learnerName="Hannah"
      courseMap={AWARENESS_MODULE_LIST.map((x) => ({ ...x, done: false }))}
      initialPhase={phase}
      resume={learnAt !== undefined ? { phase: "learn", legacy: learnAt } : undefined}
      live={false}
      exitHref="/cyber-awareness/course"
    />,
  );

describe("Cyber Awareness notes", () => {
  it("is a course with notes, on its own address; AI Fluent's address is unchanged", () => {
    expect(hasNotes("cyber-awareness")).toBe(true);
    expect(hasNotes("ai-fluent")).toBe(true);
    expect(hasNotes("ai-cleared")).toBe(false);
    expect(notesUrl("cyber-awareness")).toBe("/api/ai-fluent/notes?course=cyber-awareness");
    expect(notesUrl("ai-fluent")).toBe("/api/ai-fluent/notes");
  });

  it.each<Phase>(["learn", "practise"])("has Notes in the top bar on %s", (phase) => {
    expect(render(5, phase)).toContain(">Notes</button>");
  });

  /* UAT 12-24: Module 2's practice, the inbox, draws its own shell, and its
   * top bar had no Notes. */
  it("has Notes in the top bar, before Course, on every module's Practise, the Module 2 inbox included", { timeout: 60_000 }, () => {
    for (const m of AWARENESS_MODULE_LIST) {
      const html = render(m.n, "practise");
      expect(html.match(/>Notes<\/button>/g), `Module ${m.n}`).toHaveLength(1);
      const top = html.slice(html.indexOf('class="cv2-top"'), html.indexOf('class="cv2-body"'));
      expect(top.indexOf(">Notes</button>"), `Module ${m.n}`).toBeGreaterThan(-1);
      expect(top.indexOf(">Notes</button>"), `Module ${m.n}`).toBeLessThan(top.indexOf('class="cv2-exit"'));
    }
  });

  it("Prove has no Notes", () => {
    expect(render(5, "prove")).not.toContain("Notes</button>");
  });

  /* Renders the whole player once for every Learn screen of every module. */
  it("Save to my notes is on every Learn screen but the intro", { timeout: 60_000 }, () => {
    expect(savesEveryLearnScreen("cyber-awareness")).toBe(true);
    expect(savesEveryLearnScreen("ai-fluent")).toBe(false);
    for (const m of AWARENESS_MODULE_LIST) {
      const man = getAwarenessModule(m.n)!;
      man.learn.forEach((L, i) => {
        const html = render(m.n, "learn", i);
        expect(html.includes("Save to my notes"), `Module ${m.n} screen ${i} (${L.kind})`).toBe(L.kind !== "intro");
      });
    }
  });

  it("the empty state points at the Learn screens, not key cards", () => {
    expect(NOTES_EMPTY_LEARN).toBe("Nothing saved yet. Write a note, or press Save to my notes on any Learn screen.");
    expect(NOTES_EMPTY).toBe("Nothing saved yet. Write a note, or press Save to my notes on any key card.");
  });
});
