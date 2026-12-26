"use client";

/* The full screen a learner sees when they open a Cyber Ops module they left
 * part-way through. Nothing plays or animates behind it, and there is no
 * close, Esc or click-away: one of the two buttons decides. */

import { useEffect, useRef, useState } from "react";
import "./ResumeScreen.css";

export default function ResumeScreen({
  moduleNo,
  title,
  accent,
  label,
  onCarryOn,
  onStartAgain,
  unit = "module",
}: {
  /** What is being resumed (default a module); an extension shows "M01+". */
  unit?: "module" | "extension";
  moduleNo: number;
  title: string;
  accent: string;
  /** Plain words for the screen they were on, e.g. "Capture, stage 2 of 4: Recon". */
  label: string;
  onCarryOn: () => void;
  onStartAgain: () => Promise<void> | void;
}) {
  const [busy, setBusy] = useState(false);
  const go = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    go.current?.focus();
  }, []);
  const code = `M${String(moduleNo).padStart(2, "0")}${unit === "extension" ? "+" : ""}`;
  return (
    <div className="ops-resume" data-busy={busy ? "true" : "false"} style={{ ["--ops-accent" as string]: accent }} role="dialog" aria-modal="true" aria-labelledby="ops-resume-title" aria-describedby="ops-resume-where">
      <div className="ops-resume-card">
        <div className="ops-resume-eyebrow">
          <i className="ops-resume-dot" aria-hidden="true" />
          <b>Cyber Ops</b>
          <span>
            · Module {String(moduleNo).padStart(2, "0")}{unit === "extension" ? " extension" : ""}
          </span>
        </div>
        <h1 className="ops-resume-title" id="ops-resume-title">
          Welcome back, operator
        </h1>
        <p className="ops-resume-where" id="ops-resume-where">
          Last time you were on <b>{label}</b>.
        </p>
        <div className="ops-resume-module">
          {code} · <b>{title}</b>
        </div>
        <div className="ops-resume-actions">
          <button ref={go} type="button" className="ops-resume-go" disabled={busy} onClick={onCarryOn}>
            Carry on where you left off
          </button>
          <button
            type="button"
            className="ops-resume-again"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onStartAgain();
              } finally {
                setBusy(false);
              }
            }}
          >
            Start this {unit} again
          </button>
        </div>
      </div>
    </div>
  );
}
