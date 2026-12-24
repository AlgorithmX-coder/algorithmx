import type { WeeklyStreak as Streak } from "@/app/lib/weeklyStreak";
import { shortDate } from "@/app/lib/weeklyStreak";
import { streakCopy, type StreakLook } from "./streakCopy";
import "./weekly-streak.css";

/* The weekly streak: the last six weeks, oldest on the left and this week on
 * the right, each lit when the learner finished something in it, with the
 * course's headline number (weeks learned on Heroes, weeks in a row on Pro).
 *
 * Takes its colours and fonts from the course shell it sits in (the Night
 * Console's --hb6-* tokens on Cyber Pro, the Lit Map's --hlm-* on Cyber
 * Heroes), chosen by data-look. A screen reader hears one sentence; the six
 * markers are hidden from it. A lit week carries a tick (a shield on Heroes)
 * and this week is labelled "This week", so nothing rests on colour alone.
 * No hooks, so it renders on the server or inside a client page alike. */

function Mark({ look }: { look: StreakLook }) {
  if (look === "heroes") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2.5 4.5 5.4v6c0 4.6 3.1 8.5 7.5 10.1 4.4-1.6 7.5-5.5 7.5-10.1v-6Z" fill="currentColor" />
        <path d="m8.4 12.2 2.5 2.5 4.8-5" stroke="var(--wks-acc)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

export default function WeeklyStreak({ streak, look }: { streak: Streak; look: StreakLook }) {
  const copy = streakCopy(streak, look);
  const state = streak.weeksLearned === 0 ? "new" : streak.thisWeekDone ? "done" : "open";
  return (
    <div className="wks" data-look={look} data-state={state}>
      <p className="wks-sr">{copy.sentence}</p>
      <div className="wks-head" aria-hidden="true">
        <span className="wks-title">{copy.title}</span>
        {copy.badge ? <span className="wks-badge">{copy.badge}</span> : null}
      </div>
      <ol className="wks-weeks" aria-hidden="true">
        {streak.weeks.map((w) => (
          <li key={w.monday} data-active={w.active ? "" : undefined} data-this-week={w.thisWeek ? "" : undefined}>
            <span className="wks-dot">{w.active ? <Mark look={look} /> : null}</span>
            <span className="wks-when">{w.thisWeek ? "This week" : shortDate(w.monday)}</span>
          </li>
        ))}
      </ol>
      <p className="wks-line" aria-hidden="true">{copy.line}</p>
    </div>
  );
}
