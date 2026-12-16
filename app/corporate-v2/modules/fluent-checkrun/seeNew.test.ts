import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NEW_REPLY, PHONE_LAYOUT, replyOutOfView, replyScrollTop } from "./seeNew";

/* "See the new reply": on a phone, after a follow-up, the verdict offers a
 * way up to the corrected reply while it is out of view. Figures from a
 * 390 x 844 phone. */

describe("when the new reply counts as out of view", () => {
  it("above the view: out", () => {
    expect(replyOutOfView({ top: -400, bottom: -120, viewHeight: 844 })).toBe(true);
  });
  it("only its last few pixels at the top: still out", () => {
    expect(replyOutOfView({ top: -300, bottom: 20, viewHeight: 844 })).toBe(true);
  });
  it("only its tail in view, the start cut off above: out", () => {
    expect(replyOutOfView({ top: -180, bottom: 118, viewHeight: 844 })).toBe(true);
  });
  it("a good part of it in view: in", () => {
    expect(replyOutOfView({ top: -100, bottom: 200, viewHeight: 844 })).toBe(false);
    expect(replyOutOfView({ top: 100, bottom: 400, viewHeight: 844 })).toBe(false);
  });
  it("a short reply wholly in view: in", () => {
    expect(replyOutOfView({ top: 300, bottom: 340, viewHeight: 844 })).toBe(false);
  });
  it("below the foot of the box it scrolls in: out, even with the page showing that spot", () => {
    /* the phone's thread ends at 30; the reply runs on to 64, unseen */
    expect(replyOutOfView({ top: -380, bottom: 64, viewHeight: 844, clip: { top: -500, bottom: 30 } })).toBe(true);
    expect(replyOutOfView({ top: 100, bottom: 400, viewHeight: 844, clip: { top: 50, bottom: 600 } })).toBe(false);
  });
  it("hidden behind a pinned Next bar: out", () => {
    expect(replyOutOfView({ top: 800, bottom: 1100, viewHeight: 844, inset: 70 })).toBe(true);
  });
});

describe("going up to it", () => {
  it("puts the reply's top just under the top edge", () => {
    expect(replyScrollTop({ top: -400, scrollY: 900 })).toBe(900 - 400 - 12);
  });
  it("never above the top of the page", () => {
    expect(replyScrollTop({ top: -50, scrollY: 20 })).toBe(0);
  });
});

describe("in the practices", () => {
  const src = (f: string) => readFileSync(join(process.cwd(), "app", "corporate-v2", "modules", "fluent-checkrun", f), "utf8").replace(/\r\n/g, "\n");

  it("shows on a phone only", () => {
    expect(PHONE_LAYOUT).toBe("(max-width: 1080px)");
    const b = src("SeeNewReply.tsx");
    expect(b).toContain("window.matchMedia(PHONE_LAYOUT).matches");
    expect(b).toContain(">\n      See the new reply\n");
    const css = src("checkrun.css");
    expect(css).toMatch(/@media \(min-width: 1081px\) \{\s*\.fck-seenew \{ display: none; \}/);
  });

  it("stays drawn and is hidden, so showing it never moves the verdict", () => {
    expect(src("SeeNewReply.tsx")).toContain('hidden={!show}');
    expect(src("SeeNewReply.tsx")).not.toContain("if (!show) return null");
  });

  it("moves the focus to the reply, which can take it", () => {
    expect(src("SeeNewReply.tsx")).toContain("el.focus({ preventScroll: true })");
    expect(src("PhoneRun.tsx")).toContain('<div key={f.id} className="fph-follow" tabIndex={-1}>');
    expect(src("CheckRunPractice.tsx")).toContain('<div key={f.id} className="fck-follow" tabIndex={-1}>');
  });

  it("is offered in the verdict of a check that sends a follow-up, in both practices", () => {
    expect(src("coach.tsx")).toContain("verdict: v(stepVerdict(st, s), !!st.follow && done),");
    expect(src("coach.tsx")).toContain("<SeeNewReply selector={NEW_REPLY.phone} />");
    expect(src("CheckRunPractice.tsx")).toContain("verdict: v(stepVerdict(st, s), !!st.follow && done),");
    expect(src("CheckRunPractice.tsx")).toContain("<SeeNewReply selector={NEW_REPLY.browser} />");
    expect(NEW_REPLY).toEqual({ phone: ".fph-follow:last-child", browser: ".fck-follow:last-child" });
  });

  it("the browser practice scrolls only its own box to a follow-up, never the page", () => {
    const s = src("CheckRunPractice.tsx");
    expect(s).not.toContain('.fck-follow:last-child")?.scrollIntoView');
    expect(s).toMatch(/panel\.scrollTo\(\{ top: followScrollTop\(/);
  });
});
