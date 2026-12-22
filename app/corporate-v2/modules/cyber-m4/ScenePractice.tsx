"use client";

/* Cyber Awareness Module 4's practice ("scene", spot the risk) on the v2
 * player. Two places, as in the manifest: the café, drawn, with its
 * numbered spots; then the learner's own laptop, a real Windows 11 desktop
 * where the learner clicks the thing itself. Everything the course says is
 * in the coach: the manifest's task, the spot's own words, "Needs fixing"
 * or "Fine as it is", then the verdict. The coach lists every spot by
 * place, with a tick as each is called, as the inbox showpiece does.
 * Finishing is onComplete({}) once every spot has a call, which is when
 * the live player enables "Continue to Prove". */

import "./cyber-m4.css";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { ScenePractise } from "@/app/ai-cleared/engine/types";
import type { PracticeProps } from "@/app/corporate-v2/player/practice/types";
import Cafe from "./Cafe";
import Laptop from "./Laptop";
import { chatOf } from "./laptopData";
import { flatten, hintOf, nextLabel, nextUncalled, settledToasts, spotOfThing, tally, thingOf, verdictOf, type Call, type Calls, type Thing } from "./scene";

export default function ScenePractice({ practise: sp, fill, setCoach, onComplete, firmName, learnerName }: PracticeProps<ScenePractise>) {
  const flat = useMemo(() => flatten(sp), [sp]);
  const [calls, setCalls] = useState<Calls>({});
  const [open, setOpen] = useState<number | null>(null);
  const [view, setView] = useState(0);
  const [show, setShow] = useState<{ thing: Thing; n: number } | null>(null);

  const chat = useMemo(() => {
    const spot = flat.find((f) => thingOf(f, sp) === "chat");
    return chatOf(spot ? fill(spot.s.seen) : "");
  }, [flat, sp, fill]);

  /* From the coach (its list and Next): open the spot and bring its thing
   * into view. From the screen: the learner is already looking at it. */
  const openSpot = useCallback(
    (g: number, reveal: boolean) => {
      setOpen(g);
      setView(flat[g].vi);
      const thing = thingOf(flat[g], sp);
      if (reveal && thing) setShow((s) => ({ thing, n: (s?.n ?? 0) + 1 }));
    },
    [flat, sp],
  );
  const onThing = useCallback(
    (t: Thing) => {
      const g = spotOfThing(flat, sp, t);
      if (g !== null) openSpot(g, false);
    },
    [flat, sp, openSpot],
  );
  const gone = useMemo(() => settledToasts(flat, sp, calls, open), [flat, sp, calls, open]);
  const choose = useCallback((g: number, c: Call) => setCalls((cs) => (cs[g] ? cs : { ...cs, [g]: c })), []);

  /* A new spot or a new call starts the coach at the top. */
  const call = open !== null ? calls[open] : undefined;
  useEffect(() => {
    document.querySelector(".cv2-coach-scroll")?.scrollTo({ top: 0 });
  }, [open, call]);

  /* ---- the coach ---- */
  useEffect(() => {
    const t = tally(flat, calls);
    const viewLabel = (vi: number) => fill(sp.views[vi].label);
    const callLabel = (c: Call) => fill(c === "risk" ? sp.calls.risk : sp.calls.fine);
    const finish = { label: "Continue to Prove", onClick: () => onComplete({}) };

    const list = (
      <div className="cm4-list">
        {sp.views.map((v, vi) => {
          const mine = flat.filter((f) => f.vi === vi);
          return (
            <div key={vi}>
              <div className="cm4-group-head">
                {fill(v.label)}
                <span>
                  {mine.filter((f) => calls[f.g]).length} of {mine.length}
                </span>
              </div>
              <ul className="cv2-list">
                {mine.map((f) => (
                  <li key={f.g} className={calls[f.g] ? "done" : open === f.g ? "now" : ""}>
                    <button type="button" className="cm4-row" onClick={() => openSpot(f.g, true)}>
                      {fill(f.s.label)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    );

    if (open === null) {
      const first = nextUncalled(null, calls, t.total);
      setCoach({
        eyebrow: "Practise · spot the risk",
        title: viewLabel(view),
        task: fill(sp.task),
        children: (
          <>
            {sp.scene && <p className="cv2-p">{fill(sp.scene)}</p>}
            {list}
          </>
        ),
        hint: hintOf(t),
        next: t.done ? finish : first !== null ? { label: "Start with the first", onClick: () => openSpot(first, true) } : undefined,
      });
      return;
    }

    const f = flat[open];
    const c = calls[open];
    const v = c ? verdictOf(f.s, c) : null;
    const nxt = nextUncalled(open, calls, t.total);
    setCoach({
      eyebrow: `Practise · ${viewLabel(f.vi)}`,
      title: fill(f.s.label),
      children: (
        <>
          <span className="cv2-label">
            Spot {open + 1} of {t.total}
          </span>
          <p className="cm4-seen">{fill(f.s.seen)}</p>
          <div className="cm4-calls" role="group" aria-label="Your call">
            {(["risk", "fine"] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="cm4-call"
                disabled={!!c}
                data-state={!c ? "" : (id === "risk") === f.s.risk ? "right" : id === c ? "wrong" : ""}
                data-picked={c === id}
                onClick={() => choose(open, id)}
              >
                {callLabel(id)}
              </button>
            ))}
          </div>
          {v && (
            <div className={`cv2-fb ${v.tone} cm4-fb`} role="status" aria-live="polite">
              <b className="h">{v.title}</b>
              <p>{fill(f.s.why)}</p>
            </div>
          )}
          {list}
        </>
      ),
      hint: hintOf(t),
      next: t.done ? finish : c && nxt !== null ? { label: nextLabel(flat, open, nxt, viewLabel), onClick: () => openSpot(nxt, true) } : undefined,
    });
  }, [flat, calls, open, view, sp, fill, setCoach, onComplete, openSpot, choose]);

  /* Each place stays mounted, so the laptop is as the learner left it when
   * they look back at the café. */
  return (
    <div className="cm4">
      {sp.views.map((v, vi) => (
        <div key={vi} className="cm4-place" data-on={vi === view} aria-hidden={vi !== view}>
          {v.art === "laptop" ? (
            <Laptop firmName={firmName} learnerName={learnerName} chat={chat} show={show} onThing={onThing} gone={gone} />
          ) : (
            <Cafe
              view={v}
              base={flat.find((f) => f.vi === vi)?.g ?? 0}
              calls={calls}
              open={open}
              alt={fill(v.alt)}
              label={(si) => fill(v.spots[si].label)}
              onSpot={(g) => openSpot(g, false)}
            />
          )}
        </div>
      ))}
    </div>
  );
}
