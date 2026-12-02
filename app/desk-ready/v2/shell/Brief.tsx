"use client";

import type { ModuleDefV2 } from "./types";
import { Arrow, Btn } from "./ui";

/* "Your job today" (spec section 4): a designed first-day card at
 * Northfield Supplies, with the letterhead strip in the Part accent. */

export function Brief({ mod, onStart }: { mod: ModuleDefV2; onStart: () => void }) {
  const b = mod.brief;
  const minutes = mod.lessons.reduce((n, l) => n + l.minutes, 0);
  const initials = b.manager.name
    .split(" ")
    .map((p) => p[0])
    .join("");
  return (
    <article className="dr2-brief">
      <header className="dr2-brief-head">
        <div className="dr2-brief-co">
          <span className="dr2-brief-mark" aria-hidden>
            {b.company[0]}
          </span>
          <span>
            <span className="dr2-brief-coname">{b.company}</span>
            <span className="dr2-brief-addr">{b.address}</span>
          </span>
        </div>
        <span className="dr2-brief-stamp">{mod.number === 0 ? "Your first day" : "Your first week"}</span>
      </header>
      <div className="dr2-brief-body">
        <div className="dr2-eyebrow">Your job today</div>
        <h2 className="dr2-brief-title">{b.you}</h2>
        <p className="dr2-brief-today">{b.today}</p>
        <div className="dr2-brief-note">
          <span className="dr2-brief-avatar" aria-hidden>
            {initials}
          </span>
          <div>
            <div className="dr2-brief-from">
              <b>{b.manager.name}</b>, {b.manager.role}
            </div>
            <p>{b.note}</p>
          </div>
        </div>
        <div className="dr2-chips">
          <span className="dr2-chip">
            <span className="dr2-chip-k">Where</span>
            {b.where}
          </span>
          <span className="dr2-chip">
            <span className="dr2-chip-k">You&apos;ll use</span>
            {b.using}
          </span>
          <span className="dr2-chip">
            <span className="dr2-chip-k">Time</span>
            about {minutes} minutes
          </span>
        </div>
        <div className="dr2-brief-cta">
          <Btn size="lg" onClick={onStart}>
            Sit down at the desk <Arrow />
          </Btn>
        </div>
      </div>
    </article>
  );
}
