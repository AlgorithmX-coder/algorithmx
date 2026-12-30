import { courseName } from "@/app/lib/schoolPlaces";
import type { WholeClassPlan } from "@/app/lib/schoolClasses";
import type { SchoolWords } from "../../words";
import { moveWholeClassAction } from "../class.actions";
import ReviewForm from "./ReviewForm";

/**
 * Move a whole class up, with the price on the option before it is chosen.
 *
 * SEPTEMBER. A year group finishing Cyber Heroes and starting Cyber
 * Explorers is one decision about thirty children, and the only tool for it
 * was a dropdown on every pupil row: thirty separate moves, any of which can
 * be refused when the licence runs out. A teacher doing that finds out what
 * the twenty-ninth child costs twenty-eight moves in.
 *
 * So every destination carries its own price, worked out before the page was
 * drawn, and one that the licence cannot cover is disabled rather than
 * offered and then refused.
 *
 * Props-in and markup-only, so it can be rendered with a made-up plan and
 * LOOKED at without a school, a licence or a database behind it.
 *
 * "Move everyone" does not move anyone (UAT 2026-12-10). It opens the
 * review: which class, how many, what it costs, what stays. ReviewForm.
 */
export default function MoveWholeClass({
  classId,
  plan,
  w,
}: {
  classId: string;
  plan: WholeClassPlan;
  w: SchoolWords;
}) {
  if (plan.pupils === 0 || plan.options.length === 0) return null;
  const who = `${plan.pupils === 1 ? "the 1" : `all ${plan.pupils}`} ${plan.pupils === 1 ? w.person : w.people}`;
  const places = (n: number) => `${n} place${n === 1 ? "" : "s"}`;

  return (
    <div className="moveall">
      <h4>Move this whole {w.group} up</h4>
      <p>
        Moves all {plan.pupils} {plan.pupils === 1 ? w.person : w.people} into another {w.group} in
        one go, keeping their names, their pictures and everything they have finished. A {w.group}{" "}
        on the <b>same</b> course is free. A {w.group} on a <b>different</b> course uses one more
        place each, and the list below says how many before you choose. It is all or nothing: if
        the licence cannot cover it, nobody moves.
      </p>
      <ReviewForm
        action={moveWholeClassAction}
        fields={{ classId }}
        pick={{
          name: "toClassId",
          ariaLabel: `Move the whole ${w.group} to`,
          placeholder: `Move all ${plan.pupils} to…`,
          choices: plan.options.map((o) => {
            const course = courseName(o.toCourseSlug, o.toCourseName);
            return {
              value: o.toClassId,
              disabled: !o.affordable,
              label: `${o.toClassName} on ${course}${
                o.placesNeeded === 0 ? ", no extra places" : `, uses ${places(o.placesNeeded)}`
              }${o.affordable ? "" : " (not enough places left)"}`,
              title: `Move ${who} from ${plan.fromClassName} to ${o.toClassName}?`,
              detail:
                (o.placesNeeded === 0
                  ? `${o.toClassName} runs the same course, so no extra places are used.`
                  : `${o.toClassName} runs ${course}, a different course, so this uses ${places(o.placesNeeded)} and leaves ${places(plan.placesLeft - o.placesNeeded)} on your licence.`) +
                ` They keep their names, their pictures and everything they have finished. ${plan.fromClassName} will be empty.`,
            };
          }),
        }}
        cta="Move everyone"
        yes="Yes, move everyone"
        busy="Moving…"
      />
      <small>
        {plan.placesLeft} place{plan.placesLeft === 1 ? "" : "s"} left on your licence.
      </small>
    </div>
  );
}
