"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PREFERRED_NAME_MAX } from "@/app/lib/learnerName";

/* "Not your name? Change it" under the AI Fluent home greeting: for an
 * account made before the sign-up form asked "What should we call you?",
 * or one greeted by the wrong word. Saves the preferred name on the
 * signed-in account only (/api/account/preferred-name), then refreshes the
 * page so the greeting, the sims and the playbook all use it. Empty clears
 * it and the course goes back to the full name. */
export default function NameChange({ current }: { current: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <button type="button" className="fh-name-btn" onClick={() => { setValue(current); setError(""); setOpen(true); }}>
        Not your name? <span>Change it</span>
      </button>
    );
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (value.trim().length > PREFERRED_NAME_MAX) {
      setError(`Keep it to ${PREFERRED_NAME_MAX} characters or fewer.`);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/preferred-name", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredName: value.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(typeof data?.error === "string" ? data.error : "That did not save. Try again.");
        setBusy(false);
        return;
      }
      setOpen(false);
      setBusy(false);
      router.refresh();
    } catch {
      setError("That did not save. Check your connection and try again.");
      setBusy(false);
    }
  };

  return (
    <form className="fh-name-form" onSubmit={save} noValidate>
      <label htmlFor="fh-name-in">What should we call you?</label>
      <div className="fh-name-row">
        <input
          id="fh-name-in"
          type="text"
          autoComplete="nickname"
          maxLength={PREFERRED_NAME_MAX}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-describedby={error ? "fh-name-err" : undefined}
          aria-invalid={error ? true : undefined}
          autoFocus
        />
        <button type="submit" className="fh-name-save" disabled={busy} aria-busy={busy}>{busy ? "Saving" : "Save"}</button>
        <button type="button" className="fh-name-cancel" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
      </div>
      {error && <p id="fh-name-err" className="fh-name-err" role="alert">{error}</p>}
    </form>
  );
}
