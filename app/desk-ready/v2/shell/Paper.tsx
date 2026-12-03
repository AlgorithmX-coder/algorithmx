"use client";

import { useEffect, useState } from "react";
import type { PaperDoc } from "./types";
import { Btn } from "./ui";

/* Paperwork on the desk beside the computer (spec section 6): the delivery
 * notes a step asks the learner to type in. It sits in the help rail, at a
 * size that can be read, with tabs when there are several sheets, and a
 * "Look closer" view that shows it large. Real work at a desk means reading
 * from paper and typing into the screen, so the paper never covers the
 * practice computer. */

export function Paper({ docs }: { docs: PaperDoc[] }) {
  const [at, setAt] = useState(0);
  const [big, setBig] = useState(false);
  const doc = docs[Math.min(at, docs.length - 1)];

  useEffect(() => {
    if (!big) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setBig(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [big]);

  if (!doc) return null;
  return (
    <section className="dr2-paper" aria-label="Paperwork on your desk">
      <div className="dr2-paper-k">On your desk</div>
      {docs.length > 1 && (
        <div className="dr2-paper-tabs" role="tablist" aria-label="Choose a sheet of paper">
          {docs.map((d, i) => (
            <button key={d.label} type="button" role="tab" aria-selected={i === at} data-on={i === at ? "" : undefined} className="dr2-paper-tab" onClick={() => setAt(i)}>
              {d.label}
            </button>
          ))}
        </div>
      )}
      <div className="dr2-paper-sheet" role="img" aria-label={doc.title}>
        {doc.body}
      </div>
      <Btn tone="ghost" onClick={() => setBig(true)}>
        Look closer
      </Btn>
      {big && (
        <div className="dr2-paper-big" role="dialog" aria-modal="true" aria-label={doc.title} onClick={() => setBig(false)}>
          <div className="dr2-paper-big-inner" onClick={(e) => e.stopPropagation()}>
            {docs.length > 1 && (
              <div className="dr2-paper-tabs" role="tablist" aria-label="Choose a sheet of paper">
                {docs.map((d, i) => (
                  <button key={d.label} type="button" role="tab" aria-selected={i === at} data-on={i === at ? "" : undefined} className="dr2-paper-tab" onClick={() => setAt(i)}>
                    {d.label}
                  </button>
                ))}
              </div>
            )}
            <div className="dr2-paper-sheet" data-big="">
              {doc.body}
            </div>
            <Btn onClick={() => setBig(false)}>Close</Btn>
          </div>
        </div>
      )}
    </section>
  );
}
