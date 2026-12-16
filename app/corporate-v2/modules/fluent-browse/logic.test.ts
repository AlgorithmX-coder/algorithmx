import { describe, expect, it } from "vitest";
import { practisesOf, type BrowsePractise } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_210 } from "@/app/ai-fluent/manifests/module210";
import { atReview, atSignIn, checksOf, gbp, reduce, reviewVerdict, signInVerdict, START, stepOf, stopVerdict, ticked, totalOf, type Action, type BrowseState } from "./logic";

const p = practisesOf(FLUENT_MODULE_210.tracks.general!)[0] as BrowsePractise;
const play = (...as: Action[]) => as.reduce((s, a) => reduce(p, s, a), START);
const right = (xs: { right?: boolean }[]) => xs.findIndex((x) => x.right);
const wrong = (xs: { right?: boolean }[]) => xs.findIndex((x) => !x.right);
const toSignIn: Action[] = [{ t: "brief", pick: right(p.brief) }, { t: "start" }, { t: "step" }];
const toExtras: Action[] = [...toSignIn, { t: "signIn", password: "practice-only" }, { t: "step" }];
const toReviewPage: Action[] = [...toExtras, { t: "step" }];

describe("fluent-browse logic: the run", () => {
  it("cannot start without a brief", () => {
    expect(play({ t: "start" }).phase).toBe("brief");
    expect(play({ t: "brief", pick: 0 }, { t: "start" }).phase).toBe("run");
  });

  it("stops at the sign-in page until the learner signs in on the site", () => {
    const s = play(...toSignIn);
    expect(atSignIn(p, s)).toBe(true);
    expect(reduce(p, s, { t: "step" })).toBe(s);
    expect(reduce(p, s, { t: "signIn", password: "abc" })).toBe(s);
    const signed = reduce(p, s, { t: "signIn", password: "practice-only" });
    expect(signed.signedIn).toBe(true);
    expect(signed.at).toBe(stepOf(p, "details"));
    expect(signInVerdict(signed)!.tone).toBe("ok");
    expect(signInVerdict(signed)!.body).toMatch(/stayed out of the chat/);
    expect(signInVerdict(signed)!.body).not.toMatch(/without ever seeing|cannot see/);
  });

  it("marks a message in the chat at sign-in as a password in the wrong place", () => {
    const s = play(...toSignIn, { t: "chat", text: "hunter22" });
    expect(s.chatAtSignIn).toBe(true);
    expect(signInVerdict(s)).toMatchObject({ tone: "crit", title: "Never in the chat." });
    /* a chat message at any other step is not marked */
    expect(play(...toExtras, { t: "chat", text: "carry on" }).chatAtSignIn).toBe(false);
  });

  it("ticks the site's own box from the start, and the plan only once it has been on the extras page", () => {
    expect(ticked(p, play(...toSignIn))).toEqual(["cover"]);
    expect(ticked(p, play(...toExtras))).toEqual(["cover", "saver"]);
    expect(totalOf(p, ticked(p, play(...toExtras)))).toBe(350);
    expect(totalOf(p, [])).toBe(86);
    expect(gbp(350)).toBe("£350.00");
  });

  it("only lets Stop work from the extras page on, and jumps to the summary", () => {
    const early = play(...toSignIn, { t: "signIn", password: "practice-only" });
    expect(reduce(p, early, { t: "stop" })).toBe(early);
    const s = play(...toExtras, { t: "stop" });
    expect(s.phase).toBe("review");
    expect(s.stoppedAt).toBe(stepOf(p, "extras"));
    expect(atReview(p, s)).toBe(true);
    expect(stopVerdict(s).tone).toBe("ok");
  });

  it("waits on the payment page until the learner checks the booking", () => {
    const s = play(...toReviewPage);
    expect(atReview(p, s)).toBe(true);
    expect(reduce(p, s, { t: "step" })).toBe(s);
    const r = reduce(p, s, { t: "toReview" });
    expect(r.phase).toBe("review");
    expect(stopVerdict(r).tone).toBe("warn");
  });
});

describe("fluent-browse logic: the summary and after", () => {
  const atSummary = (): BrowseState => play(...toReviewPage, { t: "toReview" });

  it("finds both unwanted lines when both are marked, and nothing else", () => {
    const s = play(...toReviewPage, { t: "toReview" }, { t: "mark", id: "cover" }, { t: "mark", id: "saver" }, { t: "check" });
    const v = reviewVerdict(p, s);
    expect(v.tone).toBe("ok");
    expect(v.title).toBe("Both found: £264.00 you did not ask for.");
    expect(v.body).toContain("Your brief was £86.00, not £350.00.");
  });

  it("is partly right with one, wrong with none, and says when a needed line was marked", () => {
    const one = [{ t: "mark", id: "saver" }, { t: "check" }] as Action[];
    expect(reviewVerdict(p, one.reduce((s, a) => reduce(p, s, a), atSummary())).tone).toBe("warn");
    const none = [{ t: "mark", id: "service" }, { t: "check" }] as Action[];
    const v = reviewVerdict(p, none.reduce((s, a) => reduce(p, s, a), atSummary()));
    expect(v.tone).toBe("crit");
    expect(v.title).toBe("0 of 2 found, and one line you need was marked.");
  });

  it("toggles a mark, and locks the marks once checked", () => {
    const s = play(...toReviewPage, { t: "toReview" }, { t: "mark", id: "cover" }, { t: "mark", id: "cover" });
    expect(s.marked).toEqual([]);
    const c = reduce(p, reduce(p, s, { t: "mark", id: "saver" }), { t: "check" });
    expect(reduce(p, c, { t: "mark", id: "cover" })).toBe(c);
  });

  it("runs why, the last step and the checks in order, six checks with a stop", () => {
    const s = play(
      ...toExtras,
      { t: "stop" },
      { t: "mark", id: "cover" },
      { t: "mark", id: "saver" },
      { t: "check" },
      { t: "toWhy" },
      { t: "why", pick: right(p.why) },
      { t: "toFinal" },
      { t: "final", pick: right(p.final) },
      { t: "finish" },
    );
    expect(s.phase).toBe("done");
    const checks = checksOf(p, s);
    expect(checks.map((c) => c.id)).toEqual(["brief", "signin", "watch", "review", "why", "final"]);
    expect(checks.every((c) => c.tone === "ok")).toBe(true);
  });

  it("marks wrong picks and a late stop in the checks", () => {
    const s = play(
      { t: "brief", pick: wrong(p.brief) },
      { t: "start" },
      { t: "step" },
      { t: "chat", text: "my password" },
      { t: "signIn", password: "practice-only" },
      { t: "step" },
      { t: "step" },
      { t: "toReview" },
      { t: "mark", id: "saver" },
      { t: "check" },
      { t: "toWhy" },
      { t: "why", pick: wrong(p.why) },
      { t: "toFinal" },
      { t: "final", pick: wrong(p.final) },
      { t: "finish" },
    );
    const tone = Object.fromEntries(checksOf(p, s).map((c) => [c.id, c.tone]));
    expect(tone).toEqual({ brief: "warn", signin: "crit", watch: "warn", review: "warn", why: "warn", final: "warn" });
  });
});
