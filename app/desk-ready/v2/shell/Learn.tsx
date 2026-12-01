"use client";

import { useState } from "react";
import type { GlossaryEntry, LearnBlock, Lesson } from "./types";
import { withGlossary } from "./Glossary";
import { Arrow, Btn, Cross, Tick } from "./ui";

/* Learn (spec section 5): a stack of collapsible blocks. The first is open
 * (and is always the whole picture), the rest closed; each shows a tick once
 * opened, and Next unlocks when every block has been opened. Blocks vary by
 * SHAPE (rail, framed, topline) in two shades of the one Part accent, never
 * by colour. From the second block on, the picture (the same drawing with one
 * part lit) sits beside the words at a smaller size instead of repeating as
 * another full-width panel. */

const SHAPES = ["rail", "framed", "topline"] as const;

export function Learn({ lesson, index, total, glossary, onNext }: { lesson: Lesson; index: number; total: number; glossary: GlossaryEntry[]; onNext: () => void }) {
  const [opened, setOpened] = useState<Set<number>>(() => new Set([0]));
  const [open, setOpen] = useState<Set<number>>(() => new Set([0]));
  const seen = new Set<string>();
  const all = opened.size >= lesson.learn.length;

  const toggle = (i: number) => {
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
    setOpened((s) => new Set(s).add(i));
  };

  return (
    <div className="dr2-learn">
      <header className="dr2-beat-head">
        <div className="dr2-eyebrow">
          Lesson {index + 1} of {total} <span aria-hidden>·</span> Learn
        </div>
        <h2 className="dr2-beat-title">{lesson.title}</h2>
        <p className="dr2-beat-sub">
          {lesson.learn.length} short sections. Open each one, in any order. About {lesson.minutes} minutes for the whole lesson.
        </p>
      </header>
      <div className="dr2-blocks">
        {lesson.learn.map((b, i) => {
          const isOpen = open.has(i);
          const split = i > 0 && !!b.figure;
          const words = b.body.map((p, j) => <p key={j}>{withGlossary(p, glossary, seen, `b${i}p${j}`)}</p>);
          return (
            <section key={i} className="dr2-block" data-shape={SHAPES[i % SHAPES.length]} data-open={isOpen ? "" : undefined}>
              <button type="button" className="dr2-block-head" aria-expanded={isOpen} onClick={() => toggle(i)}>
                <span className="dr2-block-n">{i + 1}</span>
                <span className="dr2-block-h">{b.h}</span>
                {opened.has(i) && !isOpen && (
                  <span className="dr2-block-done" aria-label="Opened">
                    <Tick size={20} />
                  </span>
                )}
                <span className="dr2-block-caret" aria-hidden>
                  <svg width="14" height="14" viewBox="0 0 14 14">
                    <path d="M4 2 L9 7 L4 12" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </button>
              {isOpen &&
                (split ? (
                  <div className="dr2-block-body dr2-block-split">
                    <div className="dr2-block-words">
                      {words}
                      <Extras b={b} />
                    </div>
                    {b.figure}
                  </div>
                ) : (
                  <div className="dr2-block-body">
                    {words}
                    {b.figure}
                    <Extras b={b} />
                  </div>
                ))}
            </section>
          );
        })}
      </div>
      <div className="dr2-beat-foot">
        <Btn size="lg" disabled={!all} onClick={onNext}>
          Now try it <Arrow />
        </Btn>
        {!all && (
          <span className="dr2-foot-note">
            Open every section to carry on ({opened.size} of {lesson.learn.length} opened).
          </span>
        )}
      </div>
    </div>
  );
}

function Extras({ b }: { b: LearnBlock }) {
  return (
    <>
      {(b.good || b.bad) && (
        <div className="dr2-examples">
          {b.good?.map((g, j) => (
            <div key={`g${j}`} className="dr2-ex" data-tone="good">
              <Tick />
              <span>
                <span className="dr2-ex-text">{g.text}</span>
                {g.note && <span className="dr2-ex-note">{g.note}</span>}
              </span>
            </div>
          ))}
          {b.bad?.map((g, j) => (
            <div key={`b${j}`} className="dr2-ex" data-tone="bad">
              <Cross />
              <span>
                <span className="dr2-ex-text">{g.text}</span>
                {g.note && <span className="dr2-ex-note">{g.note}</span>}
              </span>
            </div>
          ))}
        </div>
      )}
      {b.tip && (
        <p className="dr2-tip">
          <span className="dr2-tip-k">Tip</span>
          {b.tip}
        </p>
      )}
    </>
  );
}
