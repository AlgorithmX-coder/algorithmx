"use client";

import NotesList from "@/app/ai-fluent/notes/NotesList";
import { useNotes } from "@/app/ai-fluent/notes/useNotes";
import { NOTES_EMPTY, type NoteRow } from "@/app/ai-fluent/notes/notes";
import "@/app/ai-fluent/notes/notes.css";

/* "My notes" on the Playbook page (UAT 12-14 point 21): every note the
 * learner kept in the course, with the same edit and delete as the
 * player's Notes drawer. It prints with the playbook. */
export default function PlaybookNotes({ initial, moduleTitles }: { initial: NoteRow[]; moduleTitles: Record<number, string> }) {
  const store = useNotes(true, initial);
  const notes = store.notes ?? [];
  return (
    <div className="fn">
      {store.error && (
        <p className="fn-error" role="alert">
          {store.error}
        </p>
      )}
      {notes.length === 0 ? <p className="fn-empty">{NOTES_EMPTY}</p> : <NotesList notes={notes} moduleTitles={moduleTitles} onUpdate={store.update} onRemove={store.remove} />}
    </div>
  );
}
