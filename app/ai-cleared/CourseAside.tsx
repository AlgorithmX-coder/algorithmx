import SimPreview from "./SimPreview";
import { type CourseSlug } from "./engine/courses";
import { K } from "./engine/tokens";
import { GENERIC_CONTACT, PRACTICE_FIRM_NAME } from "./engine/types";
import { moduleListFor } from "@/app/lib/courseModules";
import type { ModuleSummary } from "./manifests";
import { CountWord, aboutLength, totalMinutes } from "./engine/courseLength";
import type { Tool } from "./engine/types";

/* The right-hand context on the outer pages: the course's modules with
 * their minutes, a look at the simulator they will practise in, or (Cyber
 * Awareness home) who to tell when something goes wrong. It names no
 * company and no contact (owner, 2026-12-09): the practice window is
 * signed in to the invented practice company. */
export default function CourseAside({
  learnerName,
  done,
  showWindow,
  showModules = true,
  showReport,
  course = "ai-cleared",
  tool,
  modules,
}: {
  learnerName?: string;
  /* Module numbers already cleared. */
  done?: number[];
  showWindow?: boolean;
  /* Off on the course home, where the modules are the main content. */
  showModules?: boolean;
  /* The internal reporting route, in Module 8's words: on the home of a
   * course with no desk practice (Cyber Awareness), in place of the tool. */
  showReport?: boolean;
  course?: CourseSlug;
  /* The tool the window shows (AI Fluent: the learner's pick). Copilot when unset. */
  tool?: Tool;
  /* The learner's own module list where the course's is not theirs (AI
   * Fluent edition 2: the core, their picks and the finish). */
  modules?: ModuleSummary[];
}) {
  const list = modules ?? moduleListFor(course);
  const total = totalMinutes(list);
  return (
    <>
      {showModules && (
      <div className="cf-card">
        <div className="cf-label">{CountWord(list.length)} modules · {aboutLength(total)}</div>
        <ol className="cf-modules">
          {list.map((m, i) => {
            const isDone = done?.includes(m.n);
            return (
              <li key={m.n}>
                <span className={`cf-mod-n ${isDone ? "done" : ""}`}>{isDone ? "✓" : i + 1}</span>
                <span className="cf-mod-t">{m.title}</span>
                <span className="cf-mod-m">{m.minutes} min</span>
              </li>
            );
          })}
        </ol>
      </div>
      )}
      {showReport && (
        <div className="cf-card">
          <div className="cf-label">If something goes wrong</div>
          <p style={{ margin: "0 0 8px", fontSize: 15, lineHeight: 1.5, color: K.ink }}>
            Tell <b>{GENERIC_CONTACT}</b> straight away, by phone or in person.
          </p>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, color: K.muted }}>Nobody is blamed for reporting, even a false alarm.</p>
        </div>
      )}
      {showWindow && (
        <div>
          <div className="cf-window">
            <SimPreview tool={tool} firmName={PRACTICE_FIRM_NAME} learnerName={learnerName ?? "you"} />
          </div>
          <div className="cf-window-cap">Where you practise: a copy of the AI tool you use, on practice data</div>
        </div>
      )}
    </>
  );
}
