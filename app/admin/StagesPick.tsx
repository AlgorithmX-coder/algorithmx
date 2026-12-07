"use client";

import { SCHOOL_STAGES, STAGE_HINT, STAGE_LABEL, toggleStage, type SchoolStage } from "@/app/lib/schoolStages";

/**
 * The three stages of education, as ticks (owner, 2026-12-07).
 *
 * A school can teach one, two or all three, so these are checkboxes rather
 * than a choice of one. Under each is the courses it opens, because that is
 * what staff are really deciding: Cyber Pro, for one, appears only with
 * College and university. At least one is needed; the form says so while
 * none is ticked, and the server refuses an empty list as well.
 *
 * Used by the create form (licence and trial) and by the control on a
 * school's own page. Styling in admin.css under .ad-stages.
 */
export default function StagesPick({
  id,
  value,
  onChange,
  legend = "Stages of education",
}: {
  id: string;
  value: readonly SchoolStage[];
  onChange: (next: SchoolStage[]) => void;
  legend?: string;
}) {
  return (
    <fieldset className="ad-stages-pick" aria-describedby={value.length === 0 ? `${id}-need` : undefined}>
      <legend className="ad-kind-pick-label">{legend}</legend>
      <div className="ad-stages">
        {SCHOOL_STAGES.map((s) => {
          const on = value.includes(s);
          return (
            <label key={s} className="ad-check ad-stage" data-on={on ? "" : undefined}>
              <input
                type="checkbox"
                name={`${id}-stages`}
                value={s}
                checked={on}
                onChange={() => onChange(toggleStage(value, s))}
              />
              <span className="ad-stage-txt">
                {STAGE_LABEL[s]}
                <small>{STAGE_HINT[s]}</small>
              </span>
            </label>
          );
        })}
      </div>
      {value.length === 0 && (
        <span className="ad-stage-need" id={`${id}-need`}>Tick at least one. They decide which courses it can run.</span>
      )}
    </fieldset>
  );
}
