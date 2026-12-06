"use client";

import { useActionState, useRef, useState } from "react";
import { renameSelf, type RenameState } from "./accountActions";
import { NAME_MAX } from "./greeting";

/* The staff member's own display name in the sidebar card, with a small
 * control to change it. The server action saves it and revalidates the
 * /admin layout, so the avatar and the overview greeting pick up the new
 * name straight away, without signing out. */
export default function AccountName({ name }: { name: string | null }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /* Controlled, so what was typed survives a refused save: React resets
   * uncontrolled fields once a form action finishes. */
  const [draft, setDraft] = useState("");
  const changeRef = useRef<HTMLButtonElement>(null);

  function close() {
    setEditing(false);
    setError(null);
    requestAnimationFrame(() => changeRef.current?.focus());
  }

  const [, formAction, pending] = useActionState(async (prev: RenameState, formData: FormData) => {
    const result = await renameSelf(prev, formData);
    if (result.ok) close();
    else setError(result.error ?? "That did not save. Try again.");
    return result;
  }, {});

  if (!editing) {
    return (
      <div className="admin-name">
        <span className="admin-name-text" data-empty={name ? undefined : ""} title={name ?? undefined}>
          {name ?? "Add your name"}
        </span>
        <button
          ref={changeRef}
          type="button"
          className="admin-name-change"
          onClick={() => {
            setDraft(name ?? "");
            setEditing(true);
          }}
        >
          Change name
        </button>
      </div>
    );
  }

  return (
    <form className="admin-name-edit" action={formAction} data-error={error ? "" : undefined}>
      <input
        className="admin-name-input"
        name="name"
        type="text"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={NAME_MAX}
        autoFocus
        autoComplete="name"
        aria-label="Your name"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "admin-name-error" : undefined}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            close();
          }
        }}
      />
      {error ? (
        <p className="admin-name-error" id="admin-name-error" role="alert">{error}</p>
      ) : null}
      <div className="admin-name-btns">
        <button type="submit" className="ad-btn ad-btn-pri" disabled={pending}>
          {pending ? "Saving" : "Save"}
        </button>
        <button type="button" className="ad-btn" onClick={close} disabled={pending}>
          Cancel
        </button>
      </div>
    </form>
  );
}
