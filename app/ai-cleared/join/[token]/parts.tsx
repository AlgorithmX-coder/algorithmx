import type { CSSProperties, ReactNode } from "react";
import { moduleListFor } from "@/app/lib/courseModules";
import { fluentJoinCard } from "@/app/ai-fluent/salesFacts";
import { FLUENT_LIBRARY_FOR_NEW_ENROLMENTS } from "@/app/ai-fluent/library/switch";
import { aboutLength, totalMinutes } from "../../engine/courseLength";
import CampusShell, { BackLink } from "@/app/components/campus-console/CampusShell";
import CorporateBrand from "@/app/corporate/CorporateBrand";
import DeadEnd from "@/app/components/dead-end/DeadEnd";
import { COURSES, type CourseSlug } from "../../engine/courses";
import SimPreview from "../../SimPreview";
import { PRACTICE_FIRM_NAME } from "../../engine/types";

/* The pieces both join pages share, the personal invite and the firm's
 * team link: the room (the Campus Console firm family), the right-hand
 * context, the rise-in helper and the arrow. */

export const rise = (i: number) => ({ "data-rise": "", style: { "--i": i } as CSSProperties });
export const GO = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/* The room: the Cyber Secured lockup, the firm in the chrome, and the two
 * footer lines the old Frame carried. */
export function Room({ firmName, meta, two, children }: { firmName?: string; meta?: ReactNode; two?: boolean; children: ReactNode }) {
  return (
    <CampusShell
      family="firm"
      page="firm-join"
      lockup={<span className="r6-brand"><CorporateBrand /></span>}
      lockupHref="/corporate"
      lockupLabel="Cyber Secured by AlgorithmX"
      right={
        <>
          {meta}
          {firmName && <span className="r6-chip"><span className="dot" aria-hidden="true" />{firmName}</span>}
          <BackLink href="/corporate">Cyber Secured</BackLink>
        </>
      }
      width={two ? 1040 : 500}
      foot={
        <>
          <span>Nothing in the course is real data, and practice chats are never stored.</span>
          <span>Questions about your seat: <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a></span>
        </>
      }
    >
      {children}
    </CampusShell>
  );
}

/* A seat link that cannot be used: the round 8 dead end (landing lab
 * r8-state.html?s=firm-join) in the light house, with the Room's two footer
 * lines. The words and the way forward are the caller's own. */
export function DeadLink({ eyebrow, head, body, actions }: { eyebrow: string; head: string; body: string; actions?: ReactNode }) {
  return (
    <DeadEnd
      tone="secured"
      lockup="secured"
      back={{ href: "/corporate", label: "Cyber Secured" }}
      err
      eyebrow={eyebrow}
      title={head}
      glyph="unlink"
      actions={actions}
      foot={
        <>
          Nothing in the course is real data, and practice chats are never stored.
          <br />
          Questions about your seat: <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a>
        </>
      }
    >
      <p>{body}</p>
    </DeadEnd>
  );
}

/* The right-hand context: the company whose seat this is (never a contact,
 * owner 2026-12-09), the course's modules with their minutes, and the
 * simulator window they will practise in, signed in to the practice company. */
export function Aside({ course, firmName, learnerName }: { course: CourseSlug; firmName: string; learnerName?: string }) {
  const list = moduleListFor(course);
  /* AI Fluent, once a new seat gets the module library: the core, the
   * pick and the finish (app/ai-fluent/salesFacts.ts), not the nine */
  const card =
    course === "ai-fluent" && FLUENT_LIBRARY_FOR_NEW_ENROLMENTS
      ? fluentJoinCard
      : { label: `${WORDS[list.length] ?? list.length} modules · ${aboutLength(totalMinutes(list))}`, rows: list.map((m, i) => ({ mark: String(i + 1), title: m.title, minutes: `${m.minutes} min` })) };
  return (
    <aside className="r6-aside" aria-label="Your company and the course" {...rise(4)}>
      <div className="r6-card r6-firmcard">
        <span className="r6-avatar" aria-hidden="true">{firmName.slice(0, 1).toUpperCase()}</span>
        <span>
          <b>{firmName}</b>
          <small>{`Your company's ${COURSES[course].name} seats`}</small>
        </span>
      </div>
      <div className="r6-card">
        <div className="r6-cardlabel">{card.label}</div>
        <ol className="r6-modules">
          {card.rows.map((m) => (
            <li key={m.mark}>
              <span className="r6-modn">{m.mark}</span>
              <span className="r6-modt">{m.title}</span>
              <span className="r6-modm">{m.minutes}</span>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <div className="r6-window sim" inert>
          <div className="r6-simscale"><SimPreview firmName={PRACTICE_FIRM_NAME} learnerName={learnerName ?? "you"} /></div>
        </div>
        <div className="r6-wcap">Where you practise: a copy of the AI tool you use, on practice data</div>
      </div>
    </aside>
  );
}
