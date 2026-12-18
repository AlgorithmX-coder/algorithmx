import type { MailState } from "./mail";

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
  const lo = Math.min(...late.map((m) => m.time));
  const hi = Math.max(...late.map((m) => m.time));
  const end = now - MIN;
  const d = new Date(now);
  const open = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 8, 0).getTime();
  const span = hi - lo;
  /* the latest lands a minute before now; none before 8am if there is room */
  const start = Math.max(end - span, open < end ? open : -Infinity);
  const k = span > 0 ? (end - start) / span : 0;
  const when = (t: number) => Math.round((start + (t - lo) * k) / 1000) * 1000;
  return { ...mail, messages: mail.messages.map((m) => (m.time > now ? { ...m, time: when(m.time) } : m)) };
}
