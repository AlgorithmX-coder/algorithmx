import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ReportPanelBody, type SendState } from "./ReportProblem";
import type { ReportKind } from "@/app/lib/problemReport";

/* The panel's inside, drawn from its state (no DOM in this repo's vitest). */
const ids = { title: "t", intro: "i", note: "n", hint: "h" };
const noop = () => {};
const draw = (child: boolean, o: { kind?: ReportKind | null; state?: SendState; nudge?: boolean; note?: string } = {}) =>
  renderToStaticMarkup(
    <ReportPanelBody ids={ids} child={child} kind={o.kind ?? null} note={o.note ?? ""} state={o.state ?? "idle"} nudge={o.nudge ?? false} onKind={noop} onNote={noop} onSend={noop} onCancel={noop} />,
  );

describe("the report panel", () => {
  it("shows the title, the line about the screen and the five choices", () => {
    const html = draw(false);
    expect(html).toContain("Report a problem");
    expect(html).toContain("Tell us what went wrong on this screen. We can see which screen you are on.");
    expect(html.match(/class="rp-choice"/g)).toHaveLength(5);
    expect(html).toContain("I am stuck and cannot carry on");
  });
  it("has no text box at all on a children's course", () => {
    const html = draw(true);
    expect(html).not.toContain("<textarea");
    expect(html).not.toContain("Anything else");
  });
  it("offers an optional note of up to 500 characters on an adult course, with the warning", () => {
    const html = draw(false, { note: "abc" });
    expect(html).toMatch(/<textarea[^>]*maxLength="500"/);
    expect(html).toContain("Anything else we should know? (optional)");
    expect(html).toContain("Please do not put passwords or private details here.");
    expect(html).toContain("3 / 500");
  });
  it("marks the chosen answer and only lets Send go once one is chosen", () => {
    expect(draw(false)).toMatch(/class="rp-send" aria-disabled="true"/);
    const html = draw(false, { kind: "MISTAKE" });
    expect(html).toMatch(/aria-pressed="true"><span class="rp-tick" aria-hidden="true"><\/span>A mistake in the words or the answer/);
    expect(html).not.toMatch(/class="rp-send" aria-disabled/);
  });
  it("says thank you once sent, and nothing else", () => {
    const html = draw(true, { state: "sent" });
    expect(html).toContain("Thank you. We have got it.");
    expect(html).not.toContain("rp-choice");
  });
  it("asks again kindly when it did not send, or when the limit is reached", () => {
    expect(draw(false, { kind: "OTHER", state: "failed" })).toContain("That did not send just now. Please try again.");
    expect(draw(true, { kind: "OTHER", state: "limited" })).toContain("You have sent a few reports already. Thank you, we are looking at them.");
    expect(draw(true, { nudge: true })).toContain("Choose one of these first.");
  });
});
