"use client";

import { useEffect, useRef, useState } from "react";
import type { CheatEntry, CheatSheet as Sheet } from "./types";
import { KEY, readList, writeList } from "./store";
import { KeyCaps } from "./ui";

/* The cheat sheet (spec section 10): a side tab on the right edge of every
 * beat that opens a full-height panel. Closes with its button, the
 * backdrop, or Esc. Entries pin to a "Your pins" band at the top; pins are
 * remembered per module under desk2:cheat-pins-<id>. */

export function CheatTab({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="dr2-cheattab" onClick={onOpen} aria-label="Open the cheat sheet">
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
        <rect x="2" y="1.5" width="12" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 5.5 H11 M5 8.5 H11 M5 11.5 H8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span>Cheat sheet</span>
    </button>
  );
}

/** The same door as a small button in the header: always on the slim
 *  Do-it header, and on narrow screens instead of the side tab. */
export function CheatButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" className="dr2-cheatbtn" onClick={onOpen}>
      <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden>
        <rect x="2" y="1.5" width="12" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M5 5.5 H11 M5 8.5 H11 M5 11.5 H8.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
      <span>Cheat sheet</span>
    </button>
  );
}

export function CheatSheetPanel({ cs, moduleId, onClose }: { cs: Sheet; moduleId: string; onClose: () => void }) {
  const [pins, setPins] = useState<string[]>([]);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setPins(readList(KEY.pins(moduleId)));
    closeBtn.current?.focus();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", key);
      document.body.style.overflow = prev;
    };
  }, [moduleId, onClose]);

  const toggle = (code: string) =>
    setPins((p) => {
      const n = p.includes(code) ? p.filter((c) => c !== code) : [...p, code];
      writeList(KEY.pins(moduleId), n);
      return n;
    });

  const all = cs.groups.flatMap((g) => g.entries);
  const pinned = pins.map((c) => all.find((e) => e.code === c)).filter((e): e is CheatEntry => !!e);

  return (
    <div className="dr2-cs-backdrop" onClick={onClose}>
      <aside className="dr2-cs" role="dialog" aria-modal="true" aria-label={cs.title} onClick={(e) => e.stopPropagation()}>
        <header className="dr2-cs-head">
          <div>
            <div className="dr2-eyebrow">Cheat sheet</div>
            <h2 className="dr2-cs-title">{cs.title}</h2>
          </div>
          <button ref={closeBtn} type="button" className="dr2-btn" data-tone="ghost" onClick={onClose}>
            Close
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden className="dr2-ico">
              <path d="M3 3 L11 11 M11 3 L3 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="dr2-cs-body">
          <p className="dr2-cs-blurb">{cs.blurb}</p>
          <p className="dr2-cs-tip">
            <span className="dr2-cs-tipk">Tip</span>
            Tap the star on any card to pin it to the top, so the ones you lean on are always first.
          </p>
          {pinned.length > 0 && (
            <section className="dr2-cs-group" data-pins="">
              <h3 className="dr2-cs-gh">Your pins</h3>
              <div className="dr2-cs-grid">
                {pinned.map((e) => (
                  <Entry key={e.code} e={e} pinned onToggle={() => toggle(e.code)} />
                ))}
              </div>
            </section>
          )}
          {cs.sample && (
            <section className="dr2-cs-sample">
              <h3 className="dr2-cs-gh">{cs.sample.title}</h3>
              <p className="dr2-cs-samplecap">{cs.sample.caption}</p>
              {cs.sample.picture}
            </section>
          )}
          {cs.groups.map((g) => (
            <section key={g.heading} className="dr2-cs-group">
              <h3 className="dr2-cs-gh">{g.heading}</h3>
              <div className="dr2-cs-grid">
                {g.entries.map((e) => (
                  <Entry key={e.code} e={e} pinned={pins.includes(e.code)} onToggle={() => toggle(e.code)} />
                ))}
              </div>
            </section>
          ))}
          <div className="dr2-cs-end">
            <button type="button" className="dr2-btn" data-tone="ghost" onClick={onClose}>
              Back to the lesson
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
}

function Entry({ e, pinned, onToggle }: { e: CheatEntry; pinned: boolean; onToggle: () => void }) {
  return (
    <div className="dr2-cs-entry" data-pinned={pinned ? "" : undefined}>
      <button type="button" className="dr2-cs-pin" aria-pressed={pinned} aria-label={pinned ? `Unpin ${e.code}` : `Pin ${e.code} to the top`} onClick={onToggle}>
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
          <path d="M10 2 L12.4 7 L17.8 7.6 L13.8 11.3 L14.9 16.7 L10 14 L5.1 16.7 L6.2 11.3 L2.2 7.6 L7.6 7 Z" fill={pinned ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      </button>
      <div className="dr2-cs-code">
        <KeyCaps code={e.code} />
      </div>
      <p className="dr2-cs-what">{e.what}</p>
      {e.example && <p className="dr2-cs-ex">{e.example}</p>}
    </div>
  );
}
