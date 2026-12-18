import { describe, expect, it } from "vitest";
import { northfieldMail } from "../seed";
import { msg, type MailState } from "./mail";
import { storyTimes } from "./storyTimes";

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
