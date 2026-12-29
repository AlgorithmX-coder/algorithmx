"use client";

/**
 * Opens a Cyber Explorers case. If the learner's account holds a saved place
 * in it (started, not finished), a full screen asks first, before anything
 * plays: "Carry on where you left off" or "Start this case again". There is
 * no close button, Esc or click-away; one of the two buttons decides. A case
 * never started, or already finished, opens straight away.
 *
 * The decision goes to `children` as a mode plus a CaseSave the case's player
 * uses to save every frame (see caseSave.ts). The page uses the mode too: a
 * carry-on skips the block and mission briefings and lands on the saved frame.
 */

import { useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { JetBrains_Mono } from "next/font/google";
import { useResumePoint, type ResumeSnapshot } from "@/app/lib/useResumePoint";
import { primeAudio } from "./audio";
import { noSave, type CaseSave } from "./caseSave";
import "./case-resume.css";

const jet = JetBrains_Mono({ weight: ["400", "500", "700", "800"], subsets: ["latin"], variable: "--xres-jet", display: "swap" });

export type GateMode = "fresh" | "resume";

/** JSON with object keys in order: the database hands a saved state back with
 *  its keys reordered, and the same place must compare equal. */
function stableKey(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableKey).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${stableKey(o[k])}`).join(",")}}`;
  }
  return JSON.stringify(v) ?? "null";
}

/** The last frame handed to the save, so the same frame is never sent twice
 *  (carrying on, the frame the learner lands on is already the saved one). */
class SentFrame {
  private last = "";
  isNew(state: unknown, label: string): boolean {
    const key = `${stableKey(state)}|${label}`;
    if (key === this.last) return false;
    this.last = key;
    return true;
  }
  seed(state: unknown, label: string | null) {
    this.last = `${stableKey(state)}|${label ?? ""}`;
  }
  forget() {
    this.last = "";
  }
}

export default function CaseResumeGate<S>({
  caseId,
  caseNumber,
  title,
  accent,
  disabled,
  isValid,
  legacy,
  dropLegacy,
  again = "Start this case again",
  children,
}: {
  caseId: string;
  caseNumber: string;
  title: string;
  accent: string;
  /** Dev deep links: play without reading or writing the real save. */
  disabled?: boolean;
  /** Rejects a saved state this player cannot carry on from. */
  isValid: (state: unknown) => state is S;
  legacy?: () => ResumeSnapshot<S> | null;
  dropLegacy?: () => void;
  /** The start-again button ("Start this extension again" for an extension). */
  again?: string;
  /** `chose` is true when the learner was asked and picked carry on or start
   *  again, false when there was nothing to ask about. */
  children: (mode: GateMode, save: CaseSave<S>, chose: boolean) => ReactNode;
}) {
  const rp = useResumePoint<S>("explorers", caseId, { enabled: !disabled, legacy, dropLegacy });
  const [choice, setChoice] = useState<GateMode | null>(null);
  const point = rp.point && isValid(rp.point.state) ? rp.point : null;

  const { save, clear } = rp;
  // A player may report the same frame twice (a screen and the step inside
  // it). Only a real move is sent, so the newest place is the only save in
  // flight when a tab is closed.
  const [sent] = useState(() => new SentFrame());
  const caseSave = useMemo<CaseSave<S>>(
    () => ({
      resume: choice === "resume" && point ? point.state : null,
      save: (state: S, label: string) => {
        if (sent.isNew(state, label)) save(state, label);
      },
      clear: () => {
        sent.forget();
        void clear();
      },
    }),
    // `point` only changes on load or clear, both before the choice is made.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [choice, save, clear],
  );
  const dev = useMemo(() => noSave<S>(), []);

  if (disabled) return <>{children("fresh", dev, false)}</>;
  if (choice) return <>{children(choice, caseSave, true)}</>;
  if (rp.status === "ready" && !point) return <>{children("fresh", caseSave, false)}</>;

  const loading = rp.status !== "ready";
  const carryOn = () => {
    primeAudio(); // this tap is the gesture that lets WREN talk on the next screen
    if (point) sent.seed(point.state, point.label);
    setChoice("resume");
  };
  const startAgain = () => {
    void rp.clear();
    setChoice("fresh");
  };

  return (
    <div
      className={`xres ${jet.variable}`}
      data-state={loading ? "loading" : "ask"}
      style={{ "--xres-acc": accent } as CSSProperties}
      role="dialog"
      aria-modal="true"
      aria-labelledby="xres-title"
      aria-describedby={loading ? undefined : "xres-where"}
      aria-busy={loading}
    >
      <section className="xres-console">
        <i className="xres-corner" data-at="tl" aria-hidden="true" />
        <i className="xres-corner" data-at="tr" aria-hidden="true" />
        <i className="xres-corner" data-at="bl" aria-hidden="true" />
        <i className="xres-corner" data-at="br" aria-hidden="true" />
        <div className="xres-tbar" aria-hidden="true">
          <span className="xres-tdot" style={{ background: "#ff5f56" }} />
          <span className="xres-tdot" style={{ background: "#ffbd2e" }} />
          <span className="xres-tdot" style={{ background: "#27c93f" }} />
          <span className="xres-tname">ARC · CASE FILE</span>
          <span className="xres-tstat">{loading ? "OPENING" : "SAVED"}</span>
        </div>
        <div className="xres-body">
          <div className="xres-eyebrow">{caseNumber} · {loading ? "Opening the case file" : "Welcome back, Agent"}</div>
          <h1 className="xres-title" id="xres-title">{title}</h1>
          <p className="xres-where" id="xres-where">
            Last time you were on <b>{point?.label ?? "this case"}</b>.
          </p>
          <div className="xres-actions">
            <button type="button" className="xres-carry" onClick={carryOn} disabled={loading} autoFocus={!loading}>
              Carry on where you left off
            </button>
            <button type="button" className="xres-again" onClick={startAgain} disabled={loading}>
              {again}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
