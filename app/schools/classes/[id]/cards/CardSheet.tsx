/**
 * The sheet itself: one card per child, two across, ten to a page of A4.
 *
 * Separated from the page on purpose. The page's job is the gate and the
 * query, which cannot be looked at; this is the part that has to be LOOKED
 * at, on screen and on paper, and keeping it props-in means it can be
 * rendered with made-up names and checked without a database behind it.
 *
 * It holds no secret. A card carries the child's name as the class sees it
 * (the full name, numbered only when two are the same, worked out by
 * shownNames in pupilName.ts), the
 * address that opens the list of names, and what to tap. The picture password is chosen by the
 * child on first sign-in, stored hashed, and never printed or hinted at
 * here: a sheet of these left on a desk gives away a name and a code
 * that was on the board all lesson.
 */
import { CodeKeys } from "@/app/components/school-house/SchoolHouse";
import { SchoolAtom } from "@/app/schools/SchoolBrand";
import CourseLockup, { type LockupId } from "@/app/components/CourseLockup";
import type { CSSProperties } from "react";

export interface CardPupil {
  id: string;
  /** The name as a child is shown it: shownNames. */
  name: string;
}

export default function CardSheet({
  pupils,
  link,
  className,
  courseName,
  lockup,
  code,
  groupWord,
}: {
  pupils: CardPupil[];
  /** The short class link, without the https://, as a teacher writes it up. */
  link: string;
  className: string;
  courseName: string;
  /** The course's own mark, for the spine of the card. */
  lockup: LockupId;
  code: string;
  /** "Class" or "Group", capitalised, from the customer's own vocabulary. */
  groupWord: string;
}) {
  return (
    <div className="sheet">
      {pupils.map((p) => (
        <article className="card" key={p.id} data-course={lockup}>
          <header className="ctop">
            <SchoolAtom size={30} idPrefix="cardAtom" />
            <span className="cbrand">Cyber <em>School</em></span>
            <span className="clock" role="img" aria-label={courseName}><CourseLockup id={lockup} tone="sand" size={0.66} /></span>
          </header>
          <h2 className="cname">{p.name}</h2>
          <div className="cway">
            <p className="cgo">Go to</p>
            {/* --n is the address's length: cards.css sizes the type from it so
                the whole address always sits on ONE line (UAT 2026-12-10: the
                last character wrapped alone and a child could miss it). */}
            <p className="clink" style={{ "--n": link.length } as CSSProperties}>{link}</p>
          </div>
          <ol className="csteps">
            <li>
              <b>1</b> Tap your name.
            </li>
            <li>
              <b>2</b> Tap your three pictures.
            </li>
            <li className="hush">Keep your pictures secret.</li>
          </ol>
          <p className="cfoot">
            <span>{className}</span>
            <span>
              {groupWord} code{" "}
              <CodeKeys code={code} />
            </span>
          </p>
        </article>
      ))}
    </div>
  );
}
