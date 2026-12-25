import { describe, expect, it, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/app/components/lesson/InfoNarration", () => ({ stopAllSpokenAudio: vi.fn() }));

import { LEAVE_COPY, MISSION_MAP_HREF, leavingRestartsScreen } from "./lessonLeave";
import LessonHomeButton from "@/app/components/lesson/LessonHomeButton";

describe("leavingRestartsScreen", () => {
  it("leaves at once from screens with nothing to lose", () => {
    for (const t of ["video", "alert", "weekIntro", "mission", "info", "recap", "missionDebrief", "stickerUnlock", "completion"]) {
      expect(leavingRestartsScreen(t, false)).toBe(false);
    }
  });

  it("asks first from a game or a quick check, which start again on return", () => {
    for (const t of ["memoryMatch", "passwordHospital", "quickCheck", "signBingo", "setTheDial"]) {
      expect(leavingRestartsScreen(t, false)).toBe(true);
    }
  });

  it("always asks during the boss", () => {
    expect(leavingRestartsScreen("info", true)).toBe(true);
    expect(leavingRestartsScreen(undefined, true)).toBe(true);
  });

  it("does not ask when there is no screen yet", () => {
    expect(leavingRestartsScreen(undefined, false)).toBe(false);
  });
});

describe("the words", () => {
  it("are calm, British and free of dashes and pressure", () => {
    const all = Object.values(LEAVE_COPY).join(" ");
    expect(all).not.toMatch(/\u2014|\u2013/);
    expect(all.toLowerCase()).not.toMatch(/\b(lose|lost|hurry|quit|sure\?)\b/);
    expect(LEAVE_COPY.label.toLowerCase()).toContain(LEAVE_COPY.button.toLowerCase());
    expect(MISSION_MAP_HREF).toBe("/dashboard");
  });
});

describe("<LessonHomeButton>", () => {
  it("is one button named Back to my missions, with the visible words My missions", () => {
    const html = renderToStaticMarkup(createElement(LessonHomeButton, { confirm: true }));
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).toContain('aria-label="Back to my missions"');
    expect(html).toContain(">My missions</span>");
    // the question only appears once the button is pressed
    expect(html).not.toContain("alertdialog");
  });

  it("the top-bar copy is still one plain button before the page is live", () => {
    const html = renderToStaticMarkup(createElement(LessonHomeButton, { confirm: false, lifted: true }));
    expect(html.match(/<button/g)).toHaveLength(1);
    expect(html).not.toContain('class="lhb-btn lhb-ghost"');
  });
});
