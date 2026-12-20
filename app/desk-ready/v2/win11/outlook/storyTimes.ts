import type { MailState } from "./mail";
import { splitPending, unchanged } from "../stepMark";

/* The remembered mailbox carries emails stamped by whatever clock was
 * running when they arrived: the real one for most steps, a story clock
 * ("13:05" on the practice day) for some. So a step could open with emails
 * dated after its own "now" (sent at 20:12 when the clock says 13:05), or
 * at odd hours. When a step starts, any email dated after its now is
 * moved back to just before it, in the same order: kept the same distance
 * apart where they fit, or squeezed in between 8am and now where they do
 * not. Every email dated before now, including the step's own emails whose
 * times are part of the story, is left exactly as it is. */

const MIN = 60_000;

export function storyTimes(mail: MailState, now: number): MailState {
  const late = mail.messages.filter((m) => m.time > now);
  if (!late.length) return mail;
  const when = storyShift(late.map((m) => m.time), now);
  return { ...mail, messages: mail.messages.map((m) => (m.time > now ? { ...m, time: when(m.time) } : m)) };
}

/** Where storyTimes moves the times in `late` (each after `now`) to. Teams
 *  messages follow the same rule (teams/tmState.ts teamsStoryTimes). */
export function storyShift(late: readonly number[], now: number): (t: number) => number {
  const lo = Math.min(...late);
  const hi = Math.max(...late);
  const end = now - MIN;
  const d = new Date(now);
  const open = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8, 0).getTime();
  const span = hi - lo;
  /* the latest lands a minute before now; none before 8am if there is room */
  const start = Math.max(end - span, open < end ? open : -Infinity);
  const k = span > 0 ? (end - start) / span : 0;
  return (t: number) => Math.round((start + (t - lo) * k) / 1000) * 1000;
}

/* A colleague's answer still on its way when the learner moves on belongs
 * to the step that set it off. Left waiting, it came in on another step
 * (a note popping up over a different job) or, when the new step's clock
 * is earlier than the one it was sent on (13:05, then a step at 11:45), it
 * waited hours past "now" and came in dated after it. So when a step
 * starts, every answer that is not this step's own, and any sent after
 * this step's now, is put straight in the Inbox, quietly, as if it came in
 * between the steps; storyTimes then dates it before now. An answer to
 * this step's own email (the page reloaded mid-step) keeps coming as it
 * would, and so does one marked with this step (`step`, see stepMark.ts),
 * even when the reload started the step's clock again after it was sent.
 * `own`: the ids of the reply rules this step brings. */
export function settlePending(mail: MailState, now: number, own: readonly string[], step?: string): MailState {
  if (!mail.pending.length) return mail;
  const sentAt = (p: MailState["pending"][number]) => p.dueAt - (mail.rules.find((r) => r.id === p.ruleId)?.delayMs ?? 0);
  const { keep, settle } = splitPending(mail.pending, sentAt, now, own, step);
  if (unchanged(mail.pending, keep)) return mail;
  const arrived = settle
    .map((p) => ({ ...p.message, time: p.dueAt }))
    .filter((x) => !mail.messages.some((y) => y.id === x.id));
  return { ...mail, pending: keep, messages: [...arrived, ...mail.messages] };
}
