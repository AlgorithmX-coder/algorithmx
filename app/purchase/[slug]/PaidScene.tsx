/**
 * The moving picture over the paid screen, one per course (owner, 12-31:
 * "add some animation appropriate to the course").
 *
 *   Cyber Heroes     Adam and Layla in Cyber HQ, as a film still over the seal.
 *   Cyber Explorers  Alex in the middle, the hackers he is after around him.
 *   Cyber Ops        a radar sweep that finds its blips, then the readout.
 *   Cyber Pro        a terminal that types the course open.
 *
 * Every other course keeps the seal on its own. All motion is CSS and runs
 * only under prefers-reduced-motion: no-preference (buy.css); without it
 * each scene simply shows its finished frame. Decorative: aria-hidden.
 */
/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from "react";
import type { CourseAuthKey } from "@/app/components/course-auth/content";

const CREW_LEFT = ["mimic", "packrat", "siren"] as const;
const CREW_RIGHT = ["phantom-hook", "ghostwriter", "skeleton-key"] as const;

const SMALL_TICK = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 12.5l4.2 4L19 7" />
  </svg>
);

function crew(names: readonly string[], side: "l" | "r") {
  return (
    <div className={`bx-crew ${side}`}>
      {names.map((n, i) => (
        <span key={n} style={{ ["--i" as string]: i }}>
          <img src={`/explorers/crew/${n}.webp`} alt="" width={52} height={64} loading="eager" />
        </span>
      ))}
    </div>
  );
}

export default function PaidScene({ course, seal, modules }: { course: CourseAuthKey; seal: ReactNode; modules?: number }) {
  if (course === "cyberheroes") {
    return (
      <div className="bx-scene heroes" aria-hidden="true">
        <span className="bx-film">
          <img src="/characters/heroes-hq.webp" alt="" width={1600} height={1195} />
          <i className="bx-film-scan" />
        </span>
        {seal}
      </div>
    );
  }
  if (course === "cyberexplorers") {
    return (
      <div className="bx-scene explorers" aria-hidden="true">
        {crew(CREW_LEFT, "l")}
        <span className="bx-alex">
          <img src="/explorers/alex-recruit-v2.webp" alt="" width={900} height={1125} />
          <b>{SMALL_TICK}</b>
        </span>
        {crew(CREW_RIGHT, "r")}
      </div>
    );
  }
  if (course === "ops") {
    return (
      <div className="bx-scene ops" aria-hidden="true">
        <div className="bx-radar">
          <i className="sweep" />
          <i className="blip a" /><i className="blip b" /><i className="blip c" />
          <b>{SMALL_TICK}</b>
        </div>
        <p className="bx-readout"><span>Access granted</span></p>
      </div>
    );
  }
  if (course === "pro") {
    return (
      <div className="bx-scene pro" aria-hidden="true">
        <div className="bx-term">
          <div className="bar"><i /><i /><i /><em>cyber-pro</em></div>
          <p className="cmd"><span>$ unlock cyber-pro --lifetime</span></p>
          <p className="out a"><span>payment verified</span></p>
          <p className="out b"><span>{modules ?? 22} modules ready</span></p>
          <p className="ok"><span>access granted</span></p>
        </div>
      </div>
    );
  }
  return <>{seal}</>;
}
