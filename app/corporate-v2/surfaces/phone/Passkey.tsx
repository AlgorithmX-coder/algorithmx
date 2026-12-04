"use client";

/* Signing in with a passkey in Safari on iOS: the page behind, Safari's
 * bottom address bar, the system sheet that offers the saved passkey, and
 * Face ID confirming it. Apple's User Guide ("Use passkeys to sign in to
 * websites and apps on iPhone") gives the flow: the site offers the saved
 * passkey, you continue, Face ID completes the sign-in. The sheet's exact
 * layout and wording are not in Apple's published pages; see the builder's
 * report for what was guessed. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Glyph } from "./icons";

export function SafariPage({ site, children }: { site: string; children?: ReactNode }) {
  return (
    <div className="iph-saf">
      <div className="iph-saf-page">{children}</div>
      <div className="iph-saf-bar" aria-hidden="true">
        <span className="iph-sglass iph-saf-round">
          <Glyph.chevronLeft s={13} />
        </span>
        <span className="iph-sglass iph-saf-url">
          <Glyph.pageFormat s={13} />
          <span>{site}</span>
          <Glyph.reload s={12} />
        </span>
        <span className="iph-sglass iph-saf-round">
          <Glyph.ellipsis s={15} />
        </span>
      </div>
    </div>
  );
}

export function PasskeySheet({
  site,
  account,
  page,
  onContinue,
  onCancel,
}: {
  /** The site's domain as Safari shows it. */
  site: string;
  /** The account the passkey belongs to. */
  account: string;
  /** What the page behind looks like. */
  page?: ReactNode;
  /** Called once Face ID has matched. */
  onContinue?: () => void;
  onCancel?: () => void;
}) {
  const [stage, setStage] = useState<"sheet" | "face" | "done" | "closed">("sheet");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const go = () => {
    setStage("face");
    timers.current.push(setTimeout(() => setStage("done"), 1100));
    timers.current.push(
      setTimeout(() => {
        setStage("closed");
        onContinue?.();
      }, 1900),
    );
  };

  return (
    <div className="iph-pk">
      <SafariPage site={site}>{page}</SafariPage>
      {stage === "sheet" && (
        <div className="iph-pk-dim">
          <div className="iph-pk-sheet" role="dialog" aria-label="Sign In">
            <button
              type="button"
              className="iph-pk-x"
              aria-label="Close"
              onClick={() => {
                setStage("closed");
                onCancel?.();
              }}
            >
              <Glyph.xmark s={8} />
            </button>
            <span className="iph-pk-icon">
              <Glyph.passkey s={30} />
            </span>
            <b className="iph-pk-title">Sign In</b>
            <p className="iph-pk-text">
              Do you want to sign in to &ldquo;{site}&rdquo; with your saved passkey?
            </p>
            <div className="iph-pk-acct">
              <span className="iph-pk-key">
                <Glyph.passkey s={16} />
              </span>
              <span>
                <b>{account}</b>
                <small>Passkey from Passwords</small>
              </span>
            </div>
            <button type="button" className="iph-pk-go" onClick={go}>
              Continue
            </button>
            <span className="iph-pk-other">Other Options</span>
          </div>
        </div>
      )}
      {(stage === "face" || stage === "done") && (
        <div className="iph-faceid" data-stage={stage} role="status" aria-label="Face ID">
          {stage === "face" ? <Glyph.faceId s={46} /> : <Glyph.check s={40} />}
          <span>Face ID</span>
        </div>
      )}
    </div>
  );
}
