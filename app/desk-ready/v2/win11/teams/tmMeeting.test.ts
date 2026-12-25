import { describe, expect, it } from "vitest";
import { captionLines, currentAsk, fullTranscript, leavingEarly, lineMs, newRun, react, startPart, talkOptions, tick, CAPTION_MS, NUDGE_AFTER, type MeetingRun, type Want } from "./tmMeeting";
import { HARLOW_SCRIPT, INTERVIEW_QS, INTERVIEW_SCRIPT, MONDAY_PART, MONDAY_SCRIPT, SCRIPTS } from "./scripts";
import { MAIL_PEOPLE as P } from "../seed";

const T0 = 1_000_000;
const joined = (part: string): MeetingRun => startPart({ ...newRun("e-visit", "Harlow Packaging visit", HARLOW_SCRIPT), stage: "in", camera: true, mic: false, joinedAt: T0 }, part, T0);

/** Run the clock on until someone asks for something. */
function untilAsk(r0: MeetingRun, t0: number): { run: MeetingRun; t: number } {
  let r = r0;
  let t = t0;
  for (let i = 0; i < 400; i++) {
    r = tick(r, t, SCRIPTS);
    if (currentAsk(r, SCRIPTS)) return { run: r, t };
    t += 500;
  }
  throw new Error("nobody asked");
}

describe("the Harlow meeting script", () => {
  it("says its lines in turn, then waits for Jordan to say hello", () => {
    const { run, t } = untilAsk(joined("run"), T0);
    expect(run.said.map((x) => x.who)).toEqual([P.daniel.address, P.daniel.address]);
    expect(currentAsk(run, SCRIPTS)?.want.kind).toBe("speak");
    // still waiting a while later
    const later = tick(run, t + 10_000, SCRIPTS);
    expect(currentAsk(later, SCRIPTS)?.id).toBe("intro");
  });

  it("talking while muted does not count; unmuted it does, and Tom answers", () => {
    const { run, t } = untilAsk(joined("run"), T0);
    expect(react(run, { kind: "speak", muted: true }, t, SCRIPTS)).toBe(run);
    const r = react(run, { kind: "speak", muted: false }, t, SCRIPTS);
    expect(r.said[r.said.length - 1].text).toMatch(/I'm Jordan/);
    const after = tick(r, t + 4000, SCRIPTS);
    expect(after.said[after.said.length - 1].who).toBe(P.tom.address);
  });

  it("nudges once when nothing happens", () => {
    const { run, t } = untilAsk(joined("run"), T0);
    const c = SCRIPTS[HARLOW_SCRIPT].parts.run[1];
    const r = tick(run, t + lineMs(c) + NUDGE_AFTER + 10, SCRIPTS);
    expect(r.said[r.said.length - 1].text).toMatch(/on mute/);
    expect(r.said[r.said.length - 1].aside).toBe(true);
    const again = tick(r, t + lineMs(c) + NUDGE_AFTER * 3, SCRIPTS);
    expect(again.said.length).toBe(r.said.length);
  });

  it("notices the wrong share, once, and moves on for the rota window", () => {
    let { run, t } = untilAsk(joined("run"), T0);
    run = react(run, { kind: "speak", muted: false }, t, SCRIPTS);
    ({ run, t } = untilAsk(run, t + 3300));
    expect(currentAsk(run, SCRIPTS)?.id).toBe("share-rota");
    const screen = react(run, { kind: "share", share: { kind: "screen", title: "Screen 1", sound: false } }, t, SCRIPTS);
    expect(screen.said[screen.said.length - 1].text).toMatch(/whole screen/);
    expect(react(screen, { kind: "share", share: { kind: "screen", title: "Screen 1", sound: false } }, t, SCRIPTS)).toBe(screen);
    const inbox = react(screen, { kind: "share", share: { kind: "window", title: "Mail - Jordan Miles - Outlook", app: "outlook", sound: false } }, t, SCRIPTS);
    expect(inbox.said[inbox.said.length - 1].text).toMatch(/don't think that's the rota/);
    const rota = react(inbox, { kind: "share", share: { kind: "window", title: "Rota 2026 - Excel", app: "excel", sound: false } }, t, SCRIPTS);
    expect(currentAsk(rota, SCRIPTS)).toBeUndefined();
    const tom = tick(rota, t + 100, SCRIPTS);
    expect(tom.said[tom.said.length - 1].text).toMatch(/I can see the rota/);
  });

  it("an ask that is already met moves straight on (hand already up)", () => {
    let r = joined("run");
    r = { ...r, cue: 8, cueAt: T0, entered: false, hand: true };
    r = tick(r, T0, SCRIPTS);
    expect(currentAsk(r, SCRIPTS)?.id).not.toBe("hand");
  });

  it("knows when Jordan leaves early", () => {
    const r = joined("run");
    expect(leavingEarly(r, SCRIPTS)).toBe(true);
    const end = { ...r, cue: SCRIPTS[HARLOW_SCRIPT].parts.run.length - 1 };
    expect(leavingEarly(end, SCRIPTS)).toBe(false);
  });

  it("the start of the call waits for a hello in the chat, then People", () => {
    let { run, t } = untilAsk(joined("arrive"), T0);
    expect(currentAsk(run, SCRIPTS)?.want.kind).toBe("chat");
    run = react(run, { kind: "chat", text: "Hi Tom, nice to meet you" }, t, SCRIPTS);
    ({ run, t } = untilAsk(run, t));
    expect(currentAsk(run, SCRIPTS)?.want.kind).toBe("people");
  });

  it("the whole transcript has every action in it", () => {
    const lines = fullTranscript(SCRIPTS[HARLOW_SCRIPT], "run", 0).map((x) => x.text).join(" ");
    expect(lines).toMatch(/bay C/);
    expect(lines).toMatch(/payment system by \w+day \d+ \w+/);
    expect(lines).toMatch(/delivery rota/);
  });
});

describe("every interview question offers four answers (UAT 24 Dec)", () => {
  const asks = INTERVIEW_QS.map((q) => SCRIPTS[INTERVIEW_SCRIPT].parts.interview.find((c) => c.ask?.id === q.id)!.ask!);

  it("shows all four, the stronger one where `strongAt` puts it, so it moves from question to question", () => {
    const at = asks.map((a, n) => {
      const opts = talkOptions(a.want as Extract<Want, { kind: "speak" }>);
      const q = INTERVIEW_QS[n];
      expect(opts).toHaveLength(4);
      expect(new Set(opts)).toEqual(new Set([q.strong, q.weak, ...q.more.map((m) => m.line)]));
      expect(opts.indexOf(q.strong)).toBe(q.strongAt);
      return opts.indexOf(q.strong);
    });
    expect(new Set(at).size).toBe(INTERVIEW_QS.length);
  });

  it("puts the stronger answer first when no place is given, and never past the end", () => {
    expect(talkOptions({ line: "s" })).toEqual(["s"]);
    expect(talkOptions({ line: "s", weaker: { line: "w" } })).toEqual(["s", "w"]);
    expect(talkOptions({ line: "s", weaker: { line: "w", at: 9, more: [{ line: "m" }] } })).toEqual(["w", "m", "s"]);
  });

  it("each weaker answer gets Neil's own reply and he waits; the strongest moves on", () => {
    INTERVIEW_QS.forEach((q) => {
      const cue = SCRIPTS[INTERVIEW_SCRIPT].parts.interview.findIndex((c) => c.ask?.id === q.id);
      const at: MeetingRun = { ...newRun("m13-ev-interview", "Interview", INTERVIEW_SCRIPT), stage: "in", camera: true, mic: true, joinedAt: T0, part: "interview", cue, cueAt: T0, entered: true };
      expect(currentAsk(at, SCRIPTS)?.id).toBe(q.id);
      for (const m of [{ line: q.weak, reply: q.reply }, ...q.more]) {
        const r = react(at, { kind: "speak", muted: false, line: m.line }, T0 + 1000, SCRIPTS);
        expect(r.said.slice(-2).map((x) => x.text)).toEqual([m.line, m.reply]);
        expect(currentAsk(tick(r, T0 + 5000, SCRIPTS), SCRIPTS)?.id).toBe(q.id);
      }
      const ok = react(at, { kind: "speak", muted: false, line: q.strong }, T0 + 1000, SCRIPTS);
      expect(ok.said[ok.said.length - 1].text).toBe(q.strong);
      expect(currentAsk(tick(ok, T0 + 60_000, SCRIPTS), SCRIPTS)?.id).not.toBe(q.id);
    });
  });
});

describe("the interview's last question (UAT 18 Dec)", () => {
  it("each extra answer gets Neil's own reply and he waits; the strongest answer moves on", () => {
    const cue = SCRIPTS[INTERVIEW_SCRIPT].parts.interview.findIndex((c) => c.ask?.id === "q-why");
    const at: MeetingRun = { ...newRun("m13-ev-interview", "Interview", INTERVIEW_SCRIPT), stage: "in", camera: true, mic: true, joinedAt: T0, part: "interview", cue, cueAt: T0, entered: true };
    expect(currentAsk(at, SCRIPTS)?.id).toBe("q-why");
    const q = INTERVIEW_QS[2];
    for (const m of q.more) {
      const r = react(at, { kind: "speak", muted: false, line: m.line }, T0 + 1000, SCRIPTS);
      expect(r.said.slice(-2).map((x) => x.text)).toEqual([m.line, m.reply]);
      expect(currentAsk(tick(r, T0 + 5000, SCRIPTS), SCRIPTS)?.id).toBe("q-why");
    }
    const ok = react(at, { kind: "speak", muted: false, line: q.strong }, T0 + 1000, SCRIPTS);
    expect(ok.said[ok.said.length - 1].text).toBe(q.strong);
    expect(untilAsk(ok, T0 + 1000).run.said.some((x) => /let you know by Friday/.test(x.text))).toBe(true);
  });
});

describe("captions while the meeting waits on Jordan (UAT 24 Dec)", () => {
  const monday = (): MeetingRun => startPart({ ...newRun("e-monday", "Monday catch-up", MONDAY_SCRIPT), stage: "in", camera: false, mic: true, joinedAt: T0 }, MONDAY_PART, T0);

  it("keeps Emma's request up long after it was said, until Jordan shares", () => {
    const { run, t } = untilAsk(monday(), T0);
    expect(currentAsk(run, SCRIPTS)?.id).toBe("share-rota");
    const asked = run.said[run.said.length - 1];
    expect(captionLines(run, t, SCRIPTS).map((x) => x.text)).toContain(asked.text);
    // the tester's minute later, before the nudge: the request is still showing
    const later = tick(run, t + 40_000, SCRIPTS);
    expect(captionLines(later, t + 40_000, SCRIPTS).map((x) => x.text)).toEqual([asked.text]);
  });

  it("shows the nudge once it is said, and keeps that up instead", () => {
    const { run, t } = untilAsk(monday(), T0);
    const nudged = tick(run, t + 60_000, SCRIPTS);
    const last = nudged.said[nudged.said.length - 1];
    expect(last.aside).toBe(true);
    expect(captionLines(nudged, t + 120_000, SCRIPTS).map((x) => x.text)).toEqual([last.text]);
  });

  it("with nothing being waited on, old lines still fade as before", () => {
    const { run, t } = untilAsk(monday(), T0);
    const shared = react(run, { kind: "share", share: { kind: "window", title: "Rota 2026 - Excel", app: "excel", sound: false } }, t, SCRIPTS);
    expect(currentAsk(shared, SCRIPTS)).toBeUndefined();
    const quiet = { ...shared, said: shared.said.map((x) => ({ ...x, at: t - CAPTION_MS - 1 })) };
    expect(captionLines(quiet, t, SCRIPTS)).toEqual([]);
  });
});
