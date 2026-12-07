"use client";

import { useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";
import Image from "next/image";
import CourseLockup from "@/app/components/CourseLockup";
import { courseLook } from "@/app/components/school-house/courseArt";
import { createClassAction } from "./class.actions";
import type { SchoolWords } from "../words";

/**
 * Make a class.
 *
 * Three fields: what the school calls it, which year it is, and which course
 * it runs. The code is generated and shown once it exists; a teacher never
 * picks one, because a memorable code is a guessable code and this one
 * unlocks a list of children's names.
 *
 * The course is the one that matters, and it is per class rather than per
 * school so one school can run Cyber Heroes in year 4 and Cyber Explorers in
 * year 8. Only the courses the school's stages of education open are passed
 * in (see app/lib/schoolStages.ts), so the number of cards varies and no
 * copy here states one. Age ranges are shown beside each course and none is disabled: year
 * groups are named differently in every country, and a catch-up group or an
 * SEN class is a good reason to pick a course that does not match the year.
 */
export interface CourseChoice {
  id: string;
  slug: string;
  name: string;
  ageRange: string;
}

export default function NewClass({
  placesLeft,
  courses,
  onTrial = false,
  trialEnds = null,
  w,
  first = false,
  foot,
}: {
  placesLeft: number;
  courses: readonly CourseChoice[];
  onTrial?: boolean;
  trialEnds?: string | null;
  /* A youth project runs groups of young people, not classes of pupils. */
  w: SchoolWords;
  /** No classes yet: this panel is the whole page, and says so. */
  first?: boolean;
  /** One line under the form: what happens next, for the children. */
  foot?: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);

  const submit = (fd: FormData) => {
    setSaid(null);
    start(async () => {
      const res = await createClassAction(fd);
      setSaid(res.ok ? { ok: true, text: res.message ?? `${w.Group} created.` } : { ok: false, text: res.error });
      if (res.ok) form.current?.reset();
    });
  };

  return (
    <div className="share">
      <h3>{first ? "Make your first " : "Make a "}<span className="acc">{w.group}</span></h3>
      <p className="sharelede">
        {first && `You add the ${w.people} straight after, by pasting your register. `}
        {placesLeft > 0
          ? onTrial
            ? `Your trial has ${placesLeft} place${placesLeft === 1 ? "" : "s"} to try with${trialEnds ? `, until ${trialEnds}` : ""}.`
            : `Your licence has ${placesLeft} place${placesLeft === 1 ? "" : "s"} left.`
          : onTrial
            ? `Your trial places are all used. You can still make a ${w.group}, but you will not be able to add ${w.people} to it.`
            : `Your licence is full. You can still make a ${w.group}, but you will not be able to add ${w.people} to it.`}
      </p>

      <form ref={form} action={submit} className="sharerow">
        <label className="grow">
          <span>What the {w.group} is called</span>
          <input name="name" placeholder="4B" maxLength={40} required />
        </label>
        <label>
          <span>{w.yearLabel}</span>
          <input name="yearGroup" type="number" min={1} max={13} placeholder="4" />
        </label>
        {/* The course as cards, not a drop-down: it is the choice that
            matters here and the one a teacher cannot change afterwards. */}
        <fieldset className="sp-picks">
          <legend>Which course</legend>
          {courses.length === 0 && (
            <p className="shareerr">
              No course is set up for your {w.noun} yet. Email{" "}
              <a href="mailto:admissions@algorithmx.co.uk">admissions@algorithmx.co.uk</a> and we will add one.
            </p>
          )}
          {courses.map((c, i) => {
            const look = courseLook(c.slug);
            return (
              <label key={c.id} className="sp-pick" style={{ "--a": look.accent, "--a2": look.accent2 } as CSSProperties}>
                <input type="radio" name="productId" value={c.id} defaultChecked={i === 0} required aria-label={`${c.name}, ages ${c.ageRange}`} />
                <span className="art"><Image src={look.art} alt="" fill sizes="(max-width: 640px) 100vw, 340px" style={{ objectPosition: look.pos }} /></span>
                <span className="txt">
                  <CourseLockup id={look.lockup} tone="sand" size={0.8} />
                  <span className="ages">Ages {c.ageRange}</span>
                </span>
                <span className="tick" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7" /></svg></span>
              </label>
            );
          })}
        </fieldset>
        <button type="submit" disabled={pending || courses.length === 0}>{pending ? "Making…" : `Make the ${w.group}`}</button>
      </form>

      {said && (
        <p className={said.ok ? "sharedone" : "shareerr"}>{said.text}</p>
      )}
      {foot && <p className="foot">{foot}</p>}
    </div>
  );
}
