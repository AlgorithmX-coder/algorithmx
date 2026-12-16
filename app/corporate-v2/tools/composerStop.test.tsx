import { describe, expect, it, vi } from "vitest";

/* Gemini loads its typeface through next/font, which only runs under Next. */
vi.mock("next/font/google", () => {
  const font = () => ({ variable: "font-var", className: "font-class", style: { fontFamily: "font" } });
  return { Google_Sans_Flex: font };
});
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { ToolApp } from "./index";
import type { StopNote } from "./types";
import { CopilotPane as WordPane } from "@/app/corporate-v2/surfaces/word/CopilotPane";
import { CopilotPane as ExcelPane } from "@/app/corporate-v2/surfaces/excel/CopilotPane";
import { CopilotPane as OutlookPane, DraftWithCopilot } from "@/app/corporate-v2/surfaces/outlook";
import { TeamsRecapSurface } from "@/app/corporate-v2/surfaces/teamsrecap";
import { nearestScrollTop } from "@/app/corporate-v2/modules/fluent-loop/logic";

/* A stopped send says why right above the composer the learner pressed
 * send in, as an alert, in each tool and in the Word, Excel, Outlook and
 * Teams places the loops use; with nothing stopped nothing is drawn. */

const STOP: StopNote = { text: "Stopped. That looks like a phone number. Put it in square brackets, like [phone number], and send it again.", n: 1 };
const TOOLS = ["copilot", "chatgpt", "claude", "gemini"] as const;
const THREAD = [
  { id: "u", role: "user" as const, text: "First prompt" },
  { id: "a", role: "assistant" as const, text: "First reply" },
];
const noop = () => undefined;

/** The alert comes before the text box, with no other text box between. */
function stopBeforeComposer(html: string) {
  const alert = html.indexOf('role="alert"');
  expect(alert, "an alert is drawn").toBeGreaterThan(-1);
  expect(html).toContain("That looks like a phone number.");
  const box = html.indexOf("<textarea", alert);
  expect(box, "a text box follows it").toBeGreaterThan(alert);
  expect(html.slice(0, alert).match(/<textarea/g)?.length ?? 0, "the alert sits by the composer, not above an earlier box").toBe(0);
  expect(html.match(/role="alert"/g)).toHaveLength(1);
}

describe("the stop line by the composer", () => {
  for (const tool of TOOLS) {
    it(`${tool}: in an empty chat and under a thread`, () => {
      const draw = (messages: typeof THREAD | [], composerStop?: StopNote) =>
        renderToStaticMarkup(<ToolApp tool={tool} tier="enterprise" firmName="Marlow Fenwick LLP" learnerName="Hannah Cole" messages={messages} draft="Ring 01632 960123" onDraftChange={noop} onSend={noop} canSend composerStop={composerStop} />);
      stopBeforeComposer(draw([], STOP));
      stopBeforeComposer(draw(THREAD, STOP));
      expect(draw([])).not.toContain('role="alert"');
      expect(draw(THREAD)).not.toContain('role="alert"');
    });
  }

  it("Word's Copilot pane", () => {
    const c = { messages: [], draft: "x", onDraftChange: noop, onSend: noop, stop: STOP };
    stopBeforeComposer(renderToStaticMarkup(<WordPane c={c} fileName="Notes.docx" onClose={noop} onCite={noop} />));
    stopBeforeComposer(renderToStaticMarkup(<WordPane c={{ ...c, messages: THREAD.map((m) => ({ ...m, role: m.role === "user" ? ("user" as const) : ("copilot" as const) })) }} fileName="Notes.docx" onClose={noop} onCite={noop} />));
    expect(renderToStaticMarkup(<WordPane c={{ ...c, stop: undefined }} fileName="Notes.docx" onClose={noop} onCite={noop} />)).not.toContain('role="alert"');
  });

  it("Excel's Copilot pane", () => {
    const p = { open: true, messages: [], draft: "x", onDraftChange: noop, onSend: noop, stop: STOP };
    stopBeforeComposer(renderToStaticMarkup(<ExcelPane {...p} />));
    stopBeforeComposer(renderToStaticMarkup(<ExcelPane {...p} messages={THREAD} />));
    expect(renderToStaticMarkup(<ExcelPane {...p} stop={undefined} />)).not.toContain('role="alert"');
  });

  it("Outlook: the Copilot pane and Draft with Copilot", () => {
    const p = { messages: [], draft: "x", onDraftChange: noop, onSend: noop, canSend: true, stop: STOP };
    stopBeforeComposer(renderToStaticMarkup(<OutlookPane p={p} />));
    stopBeforeComposer(renderToStaticMarkup(<OutlookPane p={{ ...p, messages: THREAD }} />));
    stopBeforeComposer(renderToStaticMarkup(<DraftWithCopilot d={{ stage: "prompt", prompt: "x", stop: STOP }} />));
    stopBeforeComposer(renderToStaticMarkup(<DraftWithCopilot d={{ stage: "draft", prompt: "x", body: ["Dear Sam,"], refine: "shorter", stop: STOP }} />));
    expect(renderToStaticMarkup(<DraftWithCopilot d={{ stage: "prompt", prompt: "x" }} />)).not.toContain('role="alert"');
  });

  it("Teams: Copilot in the meeting recap", () => {
    const html = renderToStaticMarkup(
      <TeamsRecapSurface
        me={{ name: "Hannah Cole" }}
        firmName="Marlow Fenwick LLP"
        meeting={{ title: "Weekly ops meeting", when: "", seconds: 600, attendees: [{ name: "Sam" }] }}
        notes={[]}
        tasks={[]}
        transcript={[]}
        tool="copilot"
        copilot={{ messages: THREAD, draft: "x", onDraftChange: noop, onSend: noop, canSend: true, stop: STOP }}
      />,
    );
    stopBeforeComposer(html);
  });

  it("is a new alert on every stop, and gives the text box the focus back", () => {
    const src = readFileSync("app/corporate-v2/tools/shared.tsx", "utf8");
    expect(src).toMatch(/<p key=\{note\.n\} className="tool-cnote" data-tone="stop" role="alert">/);
    expect(src).toMatch(/el\.focus\(\{ preventScroll: true \}\)/);
  });
});

describe("the composer grows with a long prompt", () => {
  it("measures a text box drawn again (an empty chat, then a thread, then empty after a stop)", () => {
    const src = readFileSync("app/corporate-v2/tools/shared.tsx", "utf8");
    /* the hook follows the element itself, not only the text */
    expect(src).toMatch(/if \(el === seen\.current\) return;/);
    expect(src).toMatch(/unwatch\.current = el \? watchWidth\(el, measure\) : null;/);
    /* Word's pane uses the same hook */
    expect(readFileSync("app/corporate-v2/surfaces/word/CopilotPane.tsx", "utf8")).toMatch(/useAutoGrow\(ta, c\.draft, 140\)/);
  });
});

describe("nearestScrollTop: the coach brings a stop line into view, inside its own scroll area", () => {
  it("leaves it alone when the line is in view", () => {
    expect(nearestScrollTop({ scrollTop: 0, height: 500, top: 100, size: 40 })).toBe(0);
  });
  it("scrolls down just enough for a line below the fold", () => {
    expect(nearestScrollTop({ scrollTop: 0, height: 500, top: 700, size: 40 })).toBe(700 + 40 + 12 - 500);
  });
  it("scrolls up to a line above the view", () => {
    expect(nearestScrollTop({ scrollTop: 400, height: 500, top: 100, size: 40 })).toBe(88);
  });
  it("shows the top of a line taller than the area", () => {
    expect(nearestScrollTop({ scrollTop: 0, height: 100, top: 300, size: 200 })).toBe(288);
  });
});

describe("the loop practice passes the stop line to every place it sends from", () => {
  it("each tool in Edge, Word, Excel, Outlook's pane and Draft with Copilot, and Teams", () => {
    const src = readFileSync("app/corporate-v2/modules/fluent-loop/LoopPractice.tsx", "utf8");
    expect(src).toContain('const stopNote = !st.busy && st.status.startsWith("Stopped") ? { text: st.status, n: st.stops } : undefined;');
    expect(src.match(/stop: stopNote,/g)).toHaveLength(4);
    expect(src).toContain("composerStop={stopNote}");
    expect(src).toContain("stop: stopNote }) : null,");
    /* the coach scrolls its own area, never the page */
    expect(src).toMatch(/box\.scrollTo\(\{ top, behavior: "smooth" \}\)/);
  });
});
