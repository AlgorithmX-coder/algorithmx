"use client";

import { useState } from "react";
import { groupByModule, MAX_NOTE_BODY, type NoteRow } from "./notes";
import "./notes.css";

/* The learner's notes, newest first, in groups by module, each one
 * editable and deletable (a delete asks first). Every note is drawn as
 * text: nothing in it is ever read as HTML. Used in the player's Notes
 * drawer and on the Playbook page, where it prints with the prompts. */

const when = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/London" });

export default function NotesList({
  notes,
  moduleTitles,
  onUpdate,
  onRemove,
}: {
  notes: NoteRow[];
  moduleTitles: Record<number, string>;
  onUpdate: (id: string, body: string) => Promise<boolean>;
  onRemove: (id: string) => Promise<boolean>;
}) {
  const [editing, setEditing] = useState<{ id: string; draft: string } | null>(null);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const save = async () => {
    if (!editing || !editing.draft.trim()) return;
    setBusy(editing.id);
    const ok = await onUpdate(editing.id, editing.draft);
    setBusy(null);
    if (ok) setEditing(null);
  };
  const remove = async (id: string) => {
    setBusy(id);
    const ok = await onRemove(id);
    setBusy(null);
    if (ok) setConfirming(null);
  };

  return (
    <div className="fn-groups">
      {groupByModule(notes).map((g) => (
        <section key={g.module ?? "none"} className="fn-group">
          <h3 className="fn-group-h">{g.module ? (g.module >= 100 ? moduleTitles[g.module] ?? "Other notes" : `Module ${g.module}${moduleTitles[g.module] ? `: ${moduleTitles[g.module]}` : ""}`) : "Other notes"}</h3>
          {g.notes.map((n) => {
            const isEditing = editing?.id === n.id;
            return (
              <article key={n.id} className="fn-note" data-source={n.source ?? undefined}>
                {n.title && <h4 className="fn-note-title">{n.title}</h4>}
                {isEditing ? (
                  <div className="fn-edit">
                    <label className="fn-sr" htmlFor={`fn-edit-${n.id}`}>
                      Edit note
                    </label>
                    <textarea
                      id={`fn-edit-${n.id}`}
                      className="fn-textarea"
                      value={editing.draft}
                      maxLength={MAX_NOTE_BODY}
                      rows={Math.min(12, Math.max(3, editing.draft.split("\n").length + 1))}
                      onChange={(e) => setEditing({ id: n.id, draft: e.target.value })}
                      autoFocus
                    />
                    <div className="fn-actions">
                      <button type="button" className="fn-btn fn-btn-pri" onClick={save} disabled={busy === n.id || !editing.draft.trim()}>
                        {busy === n.id ? "Saving" : "Save"}
                      </button>
                      <button type="button" className="fn-btn" onClick={() => setEditing(null)}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="fn-note-body">{n.body}</p>
                )}
                <div className="fn-meta">
                  <span>{when(n.createdAt)}</span>
                  {n.source === "card" && <span>From a Learn screen</span>}
                  {n.source === "summary" && <span>Summarised from a lesson</span>}
                </div>
                {!isEditing &&
                  (confirming === n.id ? (
                    <div className="fn-actions fn-confirm" role="group" aria-label="Delete this note?">
                      <span>Delete this note?</span>
                      <button type="button" className="fn-btn fn-btn-del" onClick={() => remove(n.id)} disabled={busy === n.id} autoFocus>
                        {busy === n.id ? "Deleting" : "Delete"}
                      </button>
                      <button type="button" className="fn-btn" onClick={() => setConfirming(null)}>
                        Keep it
                      </button>
                    </div>
                  ) : (
                    <div className="fn-actions">
                      <button type="button" className="fn-btn" onClick={() => { setConfirming(null); setEditing({ id: n.id, draft: n.body }); }} aria-label={`Edit note${n.title ? `: ${n.title}` : ""}`}>
                        Edit
                      </button>
                      <button type="button" className="fn-btn" onClick={() => { setEditing(null); setConfirming(n.id); }} aria-label={`Delete note${n.title ? `: ${n.title}` : ""}`}>
                        Delete
                      </button>
                    </div>
                  ))}
              </article>
            );
          })}
        </section>
      ))}
    </div>
  );
}
