"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import NotesList from "./NotesList";
import { MAX_NOTE_BODY, NOTES_EMPTY } from "./notes";
import type { NotesStore } from "./useNotes";
import "./notes.css";

/* What the player's Notes drawer holds: a box to write a note, then every
 * note on this course (NotesList).
 *
 * Cyber Awareness adds "Summarise to notes" (Player.tsx): a quiet hint on
 * Learn screens, the note filling in while it streams (pending), and a
 * calm word when the highlight was kept instead (notice). Without those
 * props the panel is exactly as before. */

export type PendingSummary = {
  title: string;
  body: string;
  /* writing: still streaming; unsaved: made, but the save did not land */
  state: "writing" | "unsaved";
  onRetry: () => void;
};

export default function NotesPanel({
  store,
  module,
  moduleTitles,
  onSaved,
  empty = NOTES_EMPTY,
  hint,
  pending,
  notice,
}: {
  store: NotesStore;
  module: number;
  moduleTitles: Record<number, string>;
  onSaved: () => void;
  empty?: string;
  hint?: string;
  pending?: PendingSummary | null;
  notice?: string;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const id = useId();
  const { load, remove: removeNote } = store;
  useEffect(() => load(), [load]);
  const box = useRef<HTMLTextAreaElement>(null);
  /* the deleted note's buttons are gone: focus goes back to the write box */
  const remove = useCallback(
    async (noteId: string) => {
      const ok = await removeNote(noteId);
      if (ok) box.current?.focus();
      return ok;
    },
    [removeNote],
  );

  const save = async () => {
    if (!draft.trim() || busy) return;
    setBusy(true);
    const { note } = await store.create({ body: draft, module, source: "typed" });
    setBusy(false);
    if (note) {
      setDraft("");
      onSaved();
    }
  };

  return (
    <div className="fn">
      <form
        className="fn-write"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="fn-label" htmlFor={id}>
          Write a note
        </label>
        <textarea
          id={id}
          ref={box}
          data-autofocus
          className="fn-textarea"
          value={draft}
          maxLength={MAX_NOTE_BODY}
          rows={4}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              void save();
            }
          }}
        />
        <div className="fn-actions">
          <button type="submit" className="fn-btn fn-btn-pri" disabled={busy || !draft.trim()}>
            {busy ? "Saving" : "Save"}
          </button>
          <span className="fn-count" aria-hidden={draft.length < MAX_NOTE_BODY - 200 ? "true" : undefined}>
            {draft.length > MAX_NOTE_BODY - 200 ? `${MAX_NOTE_BODY - draft.length} characters left` : ""}
          </span>
        </div>
      </form>
      {hint && (
        <p className="fn-hint">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <path d="M12 3l1.8 4.9L18.7 9.7 13.8 11.5 12 16.4 10.2 11.5 5.3 9.7 10.2 7.9z" />
          </svg>
          <span>{hint}</span>
        </p>
      )}
      {notice && <p className="fn-sum-notice">{notice}</p>}
      {pending && (
        <article className="fn-note" data-source="summary" data-pending={pending.state} aria-busy={pending.state === "writing" ? "true" : undefined}>
          <h4 className="fn-note-title">{pending.title}</h4>
          <p className="fn-note-body">{pending.body}</p>
          <div className="fn-meta">
            <span>{pending.state === "writing" ? "Summarising from a lesson" : "Not saved yet"}</span>
          </div>
          {pending.state === "unsaved" && (
            <div className="fn-actions">
              <button type="button" className="fn-btn fn-btn-pri" onClick={pending.onRetry}>
                Save this note
              </button>
            </div>
          )}
        </article>
      )}
      {store.error && (
        <p className="fn-error" role="alert">
          {store.error}
        </p>
      )}
      {store.notes === null ? (
        !store.error && <p className="fn-quiet">Loading your notes</p>
      ) : store.notes.length === 0 ? (
        !pending && <p className="fn-empty">{empty}</p>
      ) : (
        <NotesList notes={store.notes} moduleTitles={moduleTitles} onUpdate={store.update} onRemove={remove} />
      )}
    </div>
  );
}
