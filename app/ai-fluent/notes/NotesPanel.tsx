"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import NotesList from "./NotesList";
import { MAX_NOTE_BODY, NOTES_EMPTY } from "./notes";
import type { NotesStore } from "./useNotes";
import "./notes.css";

/* What the player's Notes drawer holds: a box to write a note, then every
 * note on this course (NotesList). */

export default function NotesPanel({ store, module, moduleTitles, onSaved, empty = NOTES_EMPTY }: { store: NotesStore; module: number; moduleTitles: Record<number, string>; onSaved: () => void; empty?: string }) {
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
      {store.error && (
        <p className="fn-error" role="alert">
          {store.error}
        </p>
      )}
      {store.notes === null ? (
        !store.error && <p className="fn-quiet">Loading your notes</p>
      ) : store.notes.length === 0 ? (
        <p className="fn-empty">{empty}</p>
      ) : (
        <NotesList notes={store.notes} moduleTitles={moduleTitles} onUpdate={store.update} onRemove={remove} />
      )}
    </div>
  );
}
