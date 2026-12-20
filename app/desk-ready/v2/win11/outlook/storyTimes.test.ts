import { describe, expect, it } from "vitest";
import { northfieldMail } from "../seed";
import { msg, type MailState } from "./mail";
import { settlePending, storyTimes } from "./storyTimes";

/* UAT 18 Dec: a step with a story clock opened on emails dated after its
 * "now" (the real clock said 20:30, the step said 13:05). */

const at = (h: number, m = 0, day = 18) => new Date(2026, 11, day, h, m).getTime();
const STORY = at(13, 5);
const box = (...times: number[]): MailState => ({ ...northfieldMail(at(9)), messages: times.map((time, i) => msg({ id: `e${i}`, from: { name: "A", address: "a@x.example" }, subject: `e${i}`, body: "", time })) });
const times = (m: MailState) => m.messages.map((x) => x.time);
const hm = (t: number) => new Date(t).toTimeString().slice(0, 5);

describe("emails follow the step's clock", () => {
  it("nothing after now: the mailbox is left exactly as it is", () => {
    const m = box(at(12, 19), at(11, 32), at(23, 14, 17));
    expect(storyTimes(m, STORY)).toBe(m);
  });
  it("the tester's case: real-clock emails from 19:27 to 20:12 move to just before 13:05, same order and spacing", () => {
    const m = storyTimes(box(at(20, 12), at(19, 49), at(19, 27), at(12, 19)), STORY);
    expect(times(m).map(hm)).toEqual(["13:04", "12:41", "12:19", "12:19"]);
    expect(Math.max(...times(m))).toBeLessThan(STORY);
  });
  it("emails dated before now keep their times, including the step's own story times", () => {
    const m = storyTimes(box(at(20, 0), at(12, 19), at(9, 2), at(23, 14, 17)), STORY);
    expect(times(m).slice(1)).toEqual([at(12, 19), at(9, 2), at(23, 14, 17)]);
  });
  it("a long day of real-clock emails is squeezed in between 8am and now, in order", () => {
    const m = storyTimes(box(at(23, 0), at(14, 0), at(10, 30)), at(10, 5));
    expect(times(m).map(hm)).toEqual(["10:04", "08:34", "08:00"]);
  });
  it("an email from a later story step (15:20) on an earlier one (09:10) lands before 09:10", () => {
    const m = storyTimes(box(at(15, 20), at(9, 2)), at(9, 10));
    expect(hm(times(m)[0])).toBe("09:09");
    expect(times(m)[1]).toBe(at(9, 2));
  });
  it("very early in the day there is no room after 8am: they keep their spacing before now", () => {
    const m = storyTimes(box(at(13, 5), at(12, 5)), at(7, 30));
    expect(times(m).map(hm)).toEqual(["07:29", "06:29"]);
  });
});

/* UAT 18 Dec follow-up: an answer still on its way when the learner moved
 * to a step with an earlier clock came in hours late, dated after "now",
 * or popped up over the next step. */
describe("answers on their way when a step starts", () => {
  const RULE = { id: "r-door", when: { to: "facilities@x.example" }, delayMs: 6000, reply: { body: "", from: { name: "F", address: "facilities@x.example" } } };
  const OWN = { ...RULE, id: "r-own" };
  const waiting = (ruleId: string, sentAt: number) => ({ ruleId, dueAt: sentAt + 6000, message: msg({ id: `${ruleId}-reply`, from: { name: "F", address: "f@x.example" }, subject: "RE: x", body: "", time: 0 }) });
  const mbox = (...pending: ReturnType<typeof waiting>[]): MailState => ({ ...box(at(9, 2)), rules: [RULE, OWN], pending });
  const settle = (m: MailState, now: number, own: string[] = []) => storyTimes(settlePending(m, now, own), now);

  it("the tester's case: sent at 16:49 on a real-clock step, then a step at 11:45: it is in the Inbox at once, dated before 11:45", () => {
    const m = settle(mbox(waiting("r-door", at(16, 49))), at(11, 45));
    expect(m.pending).toHaveLength(0);
    const r = m.messages.find((x) => x.id === "r-door-reply")!;
    expect(r.folder).toBe("inbox");
    expect(r.time).toBeLessThan(at(11, 45));
    expect(Math.max(...times(m))).toBeLessThan(at(11, 45));
  });
  it("another step's answer due before now does not wait to pop up over this step: it is already in, at its own time", () => {
    const m = settle(mbox(waiting("r-door", at(11, 45))), at(16, 50));
    expect(m.pending).toHaveLength(0);
    expect(m.messages.find((x) => x.id === "r-door-reply")?.time).toBe(at(11, 45) + 6000);
  });
  it("this step's own answer (the page reloaded just after Send) still comes in the usual way", () => {
    const p = waiting("r-own", at(11, 45));
    const m0 = mbox(p);
    const m = settle(m0, at(11, 45) + 2000, ["r-own"]);
    expect(m.pending).toEqual([p]);
    expect(m.messages.some((x) => x.id === "r-own-reply")).toBe(false);
  });
  it("this step's own answer sent after now (a later clock) comes in at once, dated before now", () => {
    const m = settle(mbox(waiting("r-own", at(13, 5))), at(11, 45), ["r-own"]);
    expect(m.pending).toHaveLength(0);
    expect(m.messages.find((x) => x.id === "r-own-reply")!.time).toBeLessThan(at(11, 45));
  });
  it("nothing waiting: the mailbox is left as it is; an answer never arrives twice", () => {
    const m0 = mbox();
    expect(settlePending(m0, at(12), [])).toBe(m0);
    const p = waiting("r-door", at(10));
    const twice = { ...mbox(p), messages: [{ ...p.message, time: at(10, 1) }, ...mbox().messages] };
    expect(settlePending(twice, at(12), []).messages.filter((x) => x.id === "r-door-reply")).toHaveLength(1);
  });
});
