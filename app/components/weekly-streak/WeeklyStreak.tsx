import type { StreakWeek, WeeklyStreak as Streak } from "@/app/lib/weeklyStreak";
import { shortDate } from "@/app/lib/weeklyStreak";
import { isChildLook, streakCopy, type StreakLook } from "./streakCopy";
import "./weekly-streak.css";

/* The weekly streak, with the course's headline number: weeks of learning
 * on the children's courses (Heroes, Explorers, Ops), weeks in a row on Pro.
 *
 * Cyber Pro shows the last six weeks, oldest on the left and this week on the
 * right, each lit when the learner finished something in it. The children's
 * courses show only the weeks they earned (up to six, each under its
 * Monday's date) and then this week, dashed until it is done: a week with
 * nothing in it never appears, so a holiday leaves no gap.
 *
 * Takes its colours and fonts from the course shell it sits in (the Night
 * Console's --hb6-* tokens on Cyber Pro, the Lit Map's --hlm-* on Cyber
 * Heroes, the course home's --acc, --ink and friends on Explorers and Ops),
 * chosen by data-look. A screen reader hears one sentence; the markers are
 * hidden from it. A lit week carries the course's mark (a tick on Pro, a
 * shield on Heroes, a star on Explorers, a chevron on Ops) and this week is
 * labelled "This week", so nothing rests on colour alone. No hooks, so it
 * renders on the server or inside a client page alike. */

function Mark({ look }: { look: StreakLook }) {
  if (look === "heroes") {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2.5 4.5 5.4v6c0 4.6 3.1 8.5 7.5 10.1 4.4-1.6 7.5-5.5 7.5-10.1v-6Z" fill="currentColor" />
        <path d="m8.4 12.2 2.5 2.5 4.8-5" stroke="var(--wks-acc)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (look === "explorers") {
    // an agent's star badge
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="m12 2.8 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" />
      </svg>
    );
  }
  if (look === "ops") {
    // a rank chevron, as on the operator's rank badge
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 11.5 12 7l7 4.5M5 17.5 12 13l7 4.5" />
      </svg>
    );
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

/** What the row shows. Cyber Pro: the last six weeks, lit or not. The
 *  children's courses: only the weeks that were earned, then this week, so
 *  a holiday or a missed week simply does not appear. */
function shownWeeks(streak: Streak, look: StreakLook): StreakWeek[] {
  if (!isChildLook(look)) return streak.weeks;
  const thisMonday = streak.weeks[streak.weeks.length - 1].monday;
  return [
    ...streak.earned.map((monday) => ({ monday, active: true, thisWeek: false })),
    { monday: thisMonday, active: streak.thisWeekDone, thisWeek: true },
  ];
}

export default function WeeklyStreak({ streak, look }: { streak: Streak; look: StreakLook }) {
  const copy = streakCopy(streak, look);
  const state = streak.weeksOfLearning === 0 ? "new" : streak.thisWeekDone ? "done" : "open";
  return (
    <div className="wks" data-look={look} data-kind={isChildLook(look) ? "child" : "adult"} data-state={state}>
      <p className="wks-sr">{copy.sentence}</p>
      <div className="wks-head" aria-hidden="true">
        <span className="wks-title">{copy.title}</span>
        {copy.badge ? <span className="wks-badge">{copy.badge}</span> : null}
      </div>
      <ol className="wks-weeks" aria-hidden="true">
        {shownWeeks(streak, look).map((w) => (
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
