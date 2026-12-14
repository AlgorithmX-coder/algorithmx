"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import "./do-this.css";

/* The coach's Do-this box as a checklist (AI Fluent, UAT 12-14 point 17):
 * the instruction, then the steps to tick, then two quiet buttons that
 * open the shape of a good prompt (with Copy) and a hint, in place. The
 * ticks live on this device only: nothing is scored, saved or recorded,
 * and opening the hint is not recorded either. Drawn only when a practice
 * passes a guide; every other Do-this box (AI Cleared, Cyber Awareness)
 * stays the plain framed sentence. Prefix cv2-dt. */

export type TaskGuide = {
  /* A new id (a new turn) starts the ticks and the panels afresh. */
  id: string;
  steps?: string[];
  shape?: string;
  hint?: string;
};

export function DoThis({ task, guide }: { task?: ReactNode; guide: TaskGuide }) {
  return <Guided key={guide.id} task={task} guide={guide} />;
}

function Guided({ task, guide }: { task?: ReactNode; guide: TaskGuide }) {
  const uid = useId();
  const steps = guide.steps ?? [];
  const [ticks, setTicks] = useState<boolean[]>(() => steps.map(() => false));
  const [shapeOpen, setShapeOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const copy = async () => {
    if (!guide.shape) return;
    let ok = false;
    try {
      await navigator.clipboard.writeText(guide.shape);
      ok = true;
    } catch {
      ok = false;
    }
    setCopied(ok ? "ok" : "fail");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(""), 1800);
  };

  const done = ticks.filter(Boolean).length;
  return (
    <div className="cv2-task cv2-dt" data-guided="true">
      <b>Do this</b>
      {task && <p className="cv2-dt-lead">{task}</p>}
      {steps.length > 0 && (
        <ol className="cv2-dt-steps" aria-label={`Steps, ${done} of ${steps.length} ticked`}>
          {steps.map((s, i) => (
            <li key={i} data-done={ticks[i] ? "true" : undefined}>
              <label>
                <input
                  type="checkbox"
                  checked={!!ticks[i]}
                  onChange={(e) => setTicks((t) => t.map((x, k) => (k === i ? e.target.checked : x)))}
                />
                <span className="cv2-dt-box" aria-hidden="true" />
                <span className="cv2-dt-text">{s}</span>
              </label>
            </li>
          ))}
        </ol>
      )}
      {(guide.shape || guide.hint) && (
        <div className="cv2-dt-more">
          {guide.shape && (
            <button type="button" className="cv2-dt-btn" aria-expanded={shapeOpen} aria-controls={`${uid}-shape`} onClick={() => setShapeOpen((o) => !o)}>
              {shapeOpen ? "Hide the shape" : "Show the shape"}
            </button>
          )}
          {guide.hint && (
            <button type="button" className="cv2-dt-btn" aria-expanded={hintOpen} aria-controls={`${uid}-hint`} onClick={() => setHintOpen((o) => !o)}>
              {hintOpen ? "Hide the hint" : "Need a hint?"}
            </button>
          )}
        </div>
      )}
      {guide.shape && (
        <div id={`${uid}-shape`} className="cv2-dt-panel" data-kind="shape" hidden={!shapeOpen}>
          <div className="cv2-dt-ph">
            <span>The shape of a good prompt</span>
            <button type="button" className="cv2-dt-copy" onClick={() => void copy()}>
              {copied === "ok" ? "Copied" : copied === "fail" ? "Select and copy" : "Copy"}
            </button>
          </div>
          <p className="cv2-dt-shape">
            <Gaps text={guide.shape} />
          </p>
          <p className="cv2-dt-note">Fill each [gap] with your own words.</p>
          <span className="cv2-dt-sr" role="status">{copied === "ok" ? "Shape copied" : ""}</span>
        </div>
      )}
      {guide.hint && (
        <div id={`${uid}-hint`} className="cv2-dt-panel" data-kind="hint" hidden={!hintOpen}>
          <p>{guide.hint}</p>
        </div>
      )}
    </div>
  );
}

/* The skeleton with its [gaps] set apart. */
function Gaps({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return <>{parts.map((p, i) => (i % 2 === 1 ? <span key={i} className="gap">{p}</span> : <span key={i}>{p}</span>))}</>;
}
