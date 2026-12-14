"use client";

import "./notes.css";

/* "Save to my notes" on a key card: on the key-card Learn screen and on
 * each card in the Key card drawer. Once the card is in the learner's
 * notes it says Saved and does nothing more. */

export default function SaveCardButton({ saved, busy, onSave }: { saved: boolean; busy: boolean; onSave: () => void }) {
  return (
    <button type="button" className="cv2-btn fn-save" data-saved={saved ? "true" : undefined} disabled={saved || busy} onClick={onSave}>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        {saved ? (
          <path d="M4 2.5h8v11l-4-2.6-4 2.6z" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        ) : (
          <path d="M4 2.5h8v11l-4-2.6-4 2.6z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        )}
      </svg>
      {saved ? "Saved" : "Save to my notes"}
    </button>
  );
}
