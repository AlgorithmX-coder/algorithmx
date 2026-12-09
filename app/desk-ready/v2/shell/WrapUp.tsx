"use client";

import type { ModuleDefV2 } from "./types";
import { Arrow, Btn, Tick } from "./ui";
import { COURSE_HOME, moduleHref } from "./catalogue";
import CertificateReadyLink from "@/app/components/CertificateReadyLink";

/** The Desk Ready certificate page. */
const CERTIFICATE = "/desk-ready/certificate";

/* Wrap up (spec section 8): the one line to take away, what you can now
 * do, what is next, and the big "Back to all modules" button beside
 * "Go through it again". */

/** "Back to all modules" goes to the course home. */
export const ALL_MODULES = COURSE_HOME;

export function WrapUp({ mod, onAgain }: { mod: ModuleDefV2; onAgain: () => void }) {
  return (
    <div className="dr2-wrap">
      <div className="dr2-wrap-hero">
        <span className="dr2-wrap-badge" aria-hidden>
          <Tick size={34} />
        </span>
        <div>
          <div className="dr2-eyebrow">
            Module {mod.number} finished
          </div>
          <h2 className="dr2-beat-title">{mod.title}: done</h2>
        </div>
      </div>

      <div className="dr2-takeaway">
        <span className="dr2-takeaway-k">Take this away</span>
        <p>{mod.takeaway}</p>
      </div>

      <section>
        <div className="dr2-sect-label">You can now</div>
        <ul className="dr2-cannow">
          {mod.outcomes.map((o) => (
            <li key={o}>
              <Tick />
              <span>{o}</span>
            </li>
          ))}
        </ul>
      </section>

      {mod.next && (
        <a className="dr2-next" href={moduleHref(mod.next.id)}>
          <span className="dr2-next-k">What&apos;s next</span>
          <span className="dr2-next-title">
            {/^m[0-9]+$/.test(mod.next.id) ? `Module ${mod.next.id.replace(/^m/, "")}: ${mod.next.title}` : mod.next.title}
          </span>
          <span className="dr2-next-blurb">{mod.next.blurb}</span>
        </a>
      )}

      <div className="dr2-wrap-btns">
        {/* only once the account holds the whole course (deskCourse.ts) */}
        <CertificateReadyLink course="desk-ready" href={CERTIFICATE} className="dr2-btn" attrs={{ "data-tone": "ghost", "data-size": "lg" }} wait>
          Download your certificate <Arrow />
        </CertificateReadyLink>
        <a className="dr2-btn" data-tone="primary" data-size="xl" href={ALL_MODULES}>
          <Arrow dir="left" /> Back to all modules
        </a>
        <Btn tone="ghost" size="lg" onClick={onAgain}>
          Go through it again
        </Btn>
      </div>
    </div>
  );
}
