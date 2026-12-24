"use client";

import { useState } from "react";
import type { Lesson, QuickQuestion } from "./types";
import { Arrow, Btn, Cross, Tick, useShuffled } from "./ui";
import { OrderBoard } from "./OrderBoard";
import { orderMistake } from "./orderAnswer";

/* Quick check (spec section 7): three questions. Options are shuffled once
 * per mount; a wrong pick shows its reason and allows another try; the
 * right pick shows every reason. Formats rotate: multiple choice, "which
 * button?" on a picture, and put-in-order. No answer tells. */

export function QuickCheck({ lesson, index, total, onNext, isLast }: { lesson: Lesson; index: number; total: number; onNext: () => void; isLast: boolean }) {
  const [solved, setSolved] = useState<Set<number>>(() => new Set());
  const done = solved.size >= lesson.check.length;
  return (
    <div className="dr2-check">
      <header className="dr2-beat-head">
        <div className="dr2-eyebrow">
          Lesson {index + 1} of {total} <span aria-hidden>·</span> Quick check
        </div>
        <h2 className="dr2-beat-title">Three quick questions</h2>
        <p className="dr2-beat-sub">No marks and no clock. A wrong pick tells you why, then you try again.</p>
      </header>
      <div className="dr2-questions">
        {lesson.check.map((q, i) => (
          <Question key={i} n={i + 1} q={q} onSolved={() => setSolved((s) => new Set(s).add(i))} />
        ))}
      </div>
      <div className="dr2-beat-foot">
        <Btn size="lg" disabled={!done} onClick={onNext}>
          {isLast ? "Finish the module" : "Next lesson"} <Arrow />
        </Btn>
        {!done && <span className="dr2-foot-note">Answer all three to carry on ({solved.size} of {lesson.check.length}).</span>}
      </div>
    </div>
  );
}

function Question({ n, q, onSolved }: { n: number; q: QuickQuestion; onSolved: () => void }) {
  const label = q.kind === "choice" ? "Pick one" : q.kind === "spot" ? "Which one? Click it in the picture" : "Put these in order";
  return (
    <section className="dr2-q">
      <div className="dr2-q-head">
        <span className="dr2-q-n">{n}</span>
        <span>
          <span className="dr2-q-kind">{label}</span>
          <span className="dr2-q-text">{q.q}</span>
        </span>
      </div>
      {q.kind === "choice" && <Choice q={q} onSolved={onSolved} />}
      {q.kind === "spot" && <Spot q={q} onSolved={onSolved} />}
      {q.kind === "order" && <OrderQ q={q} onSolved={onSolved} />}
    </section>
  );
}

function Choice({ q, onSolved }: { q: Extract<QuickQuestion, { kind: "choice" }>; onSolved: () => void }) {
  const opts = useShuffled(q.options.map((o, i) => ({ ...o, i })));
  const [wrong, setWrong] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  return (
    <div className="dr2-opts">
      {opts.map((o) => {
        const isWrong = wrong.includes(o.i);
        const right = solved && o.correct;
        const state = right ? "right" : isWrong ? "wrong" : solved ? "spent" : undefined;
        return (
          <div key={o.i}>
            <button
              type="button"
              className="dr2-opt"
              data-state={state}
              disabled={solved || isWrong}
              onClick={() => {
                if (o.correct) {
                  setSolved(true);
                  onSolved();
                } else setWrong((w) => [...w, o.i]);
              }}
            >
              <span className="dr2-opt-mark">{right ? <Tick /> : isWrong ? <Cross /> : <span className="dr2-opt-dot" />}</span>
              {o.text}
            </button>
            {(solved || isWrong) && (
              <p className="dr2-why-line" data-tone={o.correct ? "good" : "plain"}>
                <b>{o.correct ? "Right. " : "Not this one. "}</b>
                {o.why}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Spot({ q, onSolved }: { q: Extract<QuickQuestion, { kind: "spot" }>; onSolved: () => void }) {
  const [marks, setMarks] = useState<Record<string, "right" | "wrong">>({});
  const [last, setLast] = useState<string | null>(null);
  const solved = Object.values(marks).includes("right");
  const pick = (id: string) => {
    if (solved) return;
    const s = q.spots.find((x) => x.id === id);
    if (!s) return;
    setLast(id);
    setMarks((m) => ({ ...m, [id]: s.correct ? "right" : "wrong" }));
    if (s.correct) onSolved();
  };
  const said = last ? q.spots.find((s) => s.id === last) : null;
  return (
    <div className="dr2-spot">
      <div className="dr2-spot-pic">{q.picture({ pick, marks })}</div>
      {said && (
        <p className="dr2-why-line" data-tone={said.correct ? "good" : "plain"}>
          <b>{said.correct ? `Right: ${said.label}. ` : `That is ${said.label}. `}</b>
          {said.why}
        </p>
      )}
    </div>
  );
}

function OrderQ({ q, onSolved }: { q: Extract<QuickQuestion, { kind: "order" }>; onSolved: () => void }) {
  const [state, setState] = useState<"idle" | "wrong" | "right">("idle");
  const [why, setWhy] = useState("");
  return (
    <div>
      <OrderBoard
        items={q.items}
        locked={state === "right"}
        onCheck={(got) => {
          const bad = orderMistake(q.items, got, q.free, q.also);
          if (bad < 0) {
            setState("right");
            onSolved();
          } else {
            setState("wrong");
            setWhy(`Not yet: "${got[bad]}" is not number ${bad + 1}. Move it, then check again.`);
          }
        }}
      />
      {state === "wrong" && <p className="dr2-why-line" data-tone="plain">{why}</p>}
      {state === "right" && (
        <p className="dr2-why-line" data-tone="good">
          <b>Right. </b>
          {q.why}
        </p>
      )}
    </div>
  );
}
