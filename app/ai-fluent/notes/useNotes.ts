"use client";

import { useCallback, useRef, useState } from "react";
import { MAX_NOTE_BODY, MAX_NOTES, NOTES_FULL, plainText, type NoteRow, type NoteSource } from "./notes";

/* The learner's notes on the client: the player's Notes drawer and the
 * Playbook page. Live, every change goes to /api/ai-fluent/notes and the
 * list follows what the server returns. In a dev preview (not live)
 * nothing is sent: notes live in this page only. */

const URL = "/api/ai-fluent/notes";
const NOT_SAVED = "That did not save. Check your connection and try again.";

export type NewNote = { body: string; title?: string | null; module?: number | null; source?: NoteSource };

export type NotesStore = {
  /* null until loaded */
  notes: NoteRow[] | null;
  error: string | null;
  load: () => void;
  /* the note saved, or why not */
  create: (n: NewNote) => Promise<{ note: NoteRow | null; error: string | null }>;
  update: (id: string, body: string) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
};

async function send(method: string, body?: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  try {
    const res = await fetch(URL, { method, headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: {} };
  }
}

export function useNotes(live: boolean, initial?: NoteRow[]): NotesStore {
  const [notes, setNotes] = useState<NoteRow[] | null>(initial ?? (live ? null : []));
  const [error, setError] = useState<string | null>(null);
  const loading = useRef(false);
  const seq = useRef(0);

  const load = useCallback(() => {
    if (!live || loading.current || notes !== null) return;
    loading.current = true;
    void send("GET").then(({ ok, data }) => {
      loading.current = false;
      if (ok && Array.isArray(data.notes)) {
        setNotes(data.notes as NoteRow[]);
        setError(null);
      } else setError("Your notes did not load. Close this and open it again.");
    });
  }, [live, notes]);

  const create = useCallback(
    async (n: NewNote): Promise<{ note: NoteRow | null; error: string | null }> => {
      const body = plainText(n.body).trim().slice(0, MAX_NOTE_BODY);
      if (!body) return { note: null, error: null };
      if (!live) {
        /* a key card is kept once, as the API does */
        const same = n.source === "card" && n.title && n.module != null ? notes?.find((x) => x.source === "card" && x.module === n.module && x.title === n.title) : undefined;
        if (same) return { note: same, error: null };
        if ((notes?.length ?? 0) >= MAX_NOTES) {
          setError(NOTES_FULL);
          return { note: null, error: NOTES_FULL };
        }
        const now = new Date(Date.now() + seq.current++).toISOString();
        const row: NoteRow = { id: `preview-${seq.current}`, module: n.module ?? null, title: n.title ?? null, body, source: n.source ?? "typed", createdAt: now, updatedAt: now };
        setNotes((all) => [row, ...(all ?? [])]);
        setError(null);
        return { note: row, error: null };
      }
      const { ok, data } = await send("POST", { ...n, body });
      if (!ok || !data.note) {
        const why = typeof data.error === "string" && data.error === NOTES_FULL ? NOTES_FULL : NOT_SAVED;
        setError(why);
        return { note: null, error: why };
      }
      const row = data.note as NoteRow;
      /* a list not loaded yet stays unloaded: the drawer loads it whole */
      setNotes((all) => (all === null ? null : [row, ...all.filter((x) => x.id !== row.id)]));
      setError(null);
      return { note: row, error: null };
    },
    [live, notes],
  );

  const update = useCallback(
    async (id: string, raw: string): Promise<boolean> => {
      const body = plainText(raw).trim().slice(0, MAX_NOTE_BODY);
      if (!body) return false;
      if (!live) {
        setNotes((all) => (all ?? []).map((x) => (x.id === id ? { ...x, body, updatedAt: new Date().toISOString() } : x)));
        return true;
      }
      const { ok, data } = await send("PATCH", { id, body });
      if (!ok || !data.note) {
        setError(NOT_SAVED);
        return false;
      }
      const row = data.note as NoteRow;
      setNotes((all) => (all ?? []).map((x) => (x.id === id ? row : x)));
      setError(null);
      return true;
    },
    [live],
  );

  const remove = useCallback(
    async (id: string): Promise<boolean> => {
      if (live) {
        const { ok } = await send("DELETE", { id });
        if (!ok) {
          setError("That did not delete. Check your connection and try again.");
          return false;
        }
      }
      setNotes((all) => (all ?? []).filter((x) => x.id !== id));
      setError(null);
      return true;
    },
    [live],
  );

  return { notes, error, load, create, update, remove };
}
