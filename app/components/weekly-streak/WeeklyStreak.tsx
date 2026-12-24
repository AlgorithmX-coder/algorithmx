import type { WeeklyStreak as Streak } from "@/app/lib/weeklyStreak";
import { WEEKDAY_SHORT } from "@/app/lib/weeklyStreak";
import { streakCopy, type StreakLook } from "./streakCopy";
import "./weekly-streak.css";

/* The weekly streak: Monday to Sunday with today marked and the days the
 * learner finished something filled in, plus how many weeks in a row.
 *
 * Takes its colours and fonts from the course shell it sits in (the Night
 * Console's --hb6-* tokens on Cyber Pro, the Lit Map's --hlm-* on Cyber
 * Heroes), chosen by data-look. A screen reader hears one sentence; the
 * seven markers are hidden from it. A filled day carries a tick (a shield on
 * Heroes) and today is labelled "Today", so nothing rests on colour alone.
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
  return (
    <div className="wks" data-look={look} data-state={!streak.everActive ? "new" : streak.daysThisWeek > 0 ? "on" : "quiet"}>
      <p className="wks-sr">{copy.sentence}</p>
      <div className="wks-head" aria-hidden="true">
        <span className="wks-title">{copy.title}</span>
        {copy.badge ? <span className="wks-badge">{copy.badge}</span> : null}
      </div>
      <ol className="wks-days" aria-hidden="true">
        {streak.days.map((d) => (
          <li key={d.key} data-active={d.active ? "" : undefined} data-today={d.today ? "" : undefined} data-future={d.future ? "" : undefined}>
            <span className="wks-dot">{d.active ? <Mark look={look} /> : null}</span>
            <span className="wks-day">{d.today ? "Today" : WEEKDAY_SHORT[d.index]}</span>
          </li>
        ))}
      </ol>
      <p className="wks-line" aria-hidden="true">{copy.line}</p>
    </div>
  );
}
