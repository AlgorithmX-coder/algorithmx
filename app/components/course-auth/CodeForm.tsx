"use client";

/**
 * The code step's form and the lines under it, in whichever skin the
 * sign-up page wears: the Night Console (na1), the daylight door (r8) or
 * the bright front door (fra). Same markup, the skin's own class names; the
 * shell around it shows the error and the notice.
 */

import { useEffect, useRef, type CSSProperties } from "react";
import { FLOW, SHARED } from "./content";
import type { CodeStep } from "./useCodeStep";

type Skin = "na1" | "r8" | "fra";

const CLS: Record<Skin, { form: string; field: string; label?: string; box: string; input: string; hair?: string; btn: string; btnLabel?: string; dots: string; hint: string; line: string; msg: string }> = {
  na1: { form: "na1-form", field: "na1-field last", label: "na1-label", box: "na1-box", input: "na1-input na1-code", hair: "na1-hair", btn: "na1-btn", btnLabel: "na1-btn-label", dots: "na1-dots", hint: "na1-hint", line: "na1-switch", msg: "na1-msg" },
  r8: { form: "", field: "r8-field", box: "in", input: "r8-code", btn: "r8-btn wide gap", dots: "r8-dots", hint: "r8-alt", line: "r8-alt", msg: "r8-msg" },
  fra: { form: "fra-form fra-form-one", field: "fra-field last", label: "fra-label", box: "fra-box", input: "fra-input fra-code", hair: "fra-hair", btn: "fra-btn", btnLabel: "fra-btn-label", dots: "fra-dots", hint: "fra-hint", line: "fra-switch", msg: "fra-msg" },
};

export function CodeForm({ step, skin, onSend }: { step: CodeStep; skin: Skin; onSend?: () => void }) {
  const c = CLS[skin];
  const F = FLOW.code;
  const inputRef = useRef<HTMLInputElement>(null);
  const { error, notice, busy } = step;
  /* Straight to the box on arrival, and back to it after a wrong code or a
     new one. */
  useEffect(() => {
    if (!busy) inputRef.current?.focus({ preventScroll: true });
  }, [error, notice, busy]);

  return (
    <form
      className={c.form || undefined}
      method="post"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        onSend?.();
        void step.submit();
      }}
    >
      <div className={c.field} style={{ "--i": 0 } as CSSProperties} data-invalid={error ? "" : undefined}>
        <label className={c.label} htmlFor="signup-code">{F.label}</label>
        <div className={c.box}>
          {/* No `name`, as on every auth input here: see DoorConsole. */}
          <input
            ref={inputRef}
            className={c.input}
            id="signup-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={`${c.msg} signup-code-hint`}
            aria-invalid={error ? true : undefined}
            value={step.code}
            onChange={(e) => step.change(e.target.value)}
          />
          {c.hair && <i className={c.hair} aria-hidden="true" />}
        </div>
      </div>
      <button className={c.btn} type="submit" disabled={busy} aria-busy={busy}>
        <span className={c.btnLabel}>
          {busy ? <>{SHARED.busy}<span className={c.dots} aria-hidden="true"><i /><i /><i /></span></> : F.submit}
        </span>
      </button>
      <p className={c.hint} id="signup-code-hint">{F.hint}</p>
    </form>
  );
}

export function CodeFoot({ step, skin }: { step: CodeStep; skin: Skin }) {
  const F = FLOW.code;
  return (
    <p className={CLS[skin].line}>
      {step.wait > 0 ? (
        <span>{F.waitLead} {step.wait}s</span>
      ) : (
        <button type="button" className="code-link" onClick={() => void step.resend()} disabled={step.sending || step.busy}>
          {step.sending ? F.resending : F.resend}
        </button>
      )}
      <span className="code-dot" aria-hidden="true">·</span>
      <button type="button" className="code-link" onClick={step.cancel} disabled={step.busy}>{F.change}</button>
    </p>
  );
}

/** The line under the title: where the code went. */
export function codeSub(step: CodeStep): string {
  return `${FLOW.code.subBefore}${step.pending?.email ?? ""}${FLOW.code.subAfter}`;
}
