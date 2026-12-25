"use client";

import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import "./drawer.css";

/* A side drawer over the course player (AI Fluent's Key card and Notes).
 * It sits over the desk without touching it: the screen underneath stays
 * mounted, so a practice keeps its typed text and its sends. Focus moves
 * in on open and goes back to the button that opened it on close; Escape
 * and the close button close it. Modal (the default): a scrim, Tab stays
 * inside, a click outside closes it. Not modal: no scrim, the screen
 * beside it stays usable (a Prove item's answers), Escape closes it only
 * from inside. On a phone it is a full-screen sheet (drawer.css). */

const FOCUSABLE = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])';

export default function Drawer({
  label,
  eyebrow,
  onClose,
  returnFocus,
  children,
  footer,
  name,
  modal = true,
  initialFocus = "field",
}: {
  /* The dialog's name, shown as its title. */
  label: string;
  eyebrow?: string;
  onClose: () => void;
  /* The button that opened it: focus goes back there on close. */
  returnFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
  footer?: ReactNode;
  /* data-drawer, for the stylesheet and tests. */
  name?: string;
  modal?: boolean;
  /* Where focus goes on open: the first field (the default), or the close
   * button, so opening it from elsewhere (Summarise to notes) does not
   * raise a phone's keyboard. Read once, on open. */
  initialFocus?: "field" | "close";
}) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  const focusTo = useRef(initialFocus);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const box = ref.current;
    const back = returnFocus?.current ?? null;
    /* the first field if there is one, otherwise the close button */
    const first = (focusTo.current === "field" ? box?.querySelector<HTMLElement>("[data-autofocus]") : null) ?? box?.querySelector<HTMLElement>(".cvp-dr-x");
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (!box) return;
      const at = document.activeElement as HTMLElement | null;
      if (e.key === "Escape") {
        if (!modal && !(at && box.contains(at))) return;
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
        return;
      }
      if (e.key !== "Tab" || !modal) return;
      const list = Array.from(box.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null || el === at);
      if (!list.length) {
        e.preventDefault();
        return;
      }
      const a = list[0];
      const z = list[list.length - 1];
      if (!at || !box.contains(at)) {
        e.preventDefault();
        a.focus();
      } else if (e.shiftKey && at === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && at === z) {
        e.preventDefault();
        a.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      back?.focus();
    };
  }, [returnFocus, modal]);

  return (
    <div className="cvp-dr-wrap" data-drawer={name} data-modal={modal ? "true" : "false"}>
      {modal && <div className="cvp-dr-scrim" aria-hidden="true" onMouseDown={() => closeRef.current()} />}
      <section ref={ref} className="cvp-dr" role="dialog" aria-modal={modal ? "true" : "false"} aria-labelledby={titleId}>
        <header className="cvp-dr-head">
          <div className="cvp-dr-titles">
            {eyebrow && <span className="cvp-dr-eyebrow">{eyebrow}</span>}
            <h2 id={titleId} className="cvp-dr-title">{label}</h2>
          </div>
          <button type="button" className="cvp-dr-x" onClick={() => closeRef.current()} aria-label={`Close ${label.toLowerCase()}`}>
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="cvp-dr-body">{children}</div>
        {footer && <div className="cvp-dr-foot">{footer}</div>}
      </section>
    </div>
  );
}

/* The top-bar button that opens a drawer. */
export function DrawerButton({ label, open, onClick, icon, btnRef }: { label: string; open: boolean; onClick: () => void; icon: ReactNode; btnRef: RefObject<HTMLButtonElement | null> }) {
  return (
    <button ref={btnRef} type="button" className="cv2-topbtn" aria-haspopup="dialog" aria-expanded={open} onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}
