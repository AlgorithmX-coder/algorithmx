"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { decideSave, SAVE_FAILED_MESSAGE, SAVE_FULL_MESSAGE } from "./savedTopics";

/* The learner's saved topics in the browser, kept in step with their account
 * (/api/pro/saved). A press shows at once and is sent straight away; if the
 * account does not take it, the star goes back to how it was and a short
 * message says so. A topic waiting on its answer ignores a second press.
 *
 * `ids` is null until the list is known, and stays null when it could not be
 * read: the stars are then not shown, rather than shown wrong. */

export interface SavedTopicsState {
  ids: readonly string[] | null;
  isSaved: (id: string) => boolean;
  toggle: (id: string) => void;
  /** A short message after a save that did not go through, or null. */
  message: string | null;
}

/** Apply a server answer to an optimistic change: keep it, or put it back. */
export function rollback(list: readonly string[], id: string, wasSaved: boolean): string[] {
  const without = list.filter((x) => x !== id);
  return wasSaved ? [id, ...without] : without;
}

export function useSavedTopics(initial?: readonly string[] | null): SavedTopicsState {
  const [ids, setIds] = useState<readonly string[] | null>(initial ?? null);
  const [message, setMessage] = useState<string | null>(null);
  const idsRef = useRef(ids);
  useEffect(() => { idsRef.current = ids; }, [ids]);
  const inFlight = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (initial !== undefined) return; // the page already read them on the server
    let live = true;
    (async () => {
      try {
        const res = await fetch("/api/pro/saved", { cache: "no-store" });
        const data = (await res.json().catch(() => null)) as { saved?: unknown } | null;
        if (live && res.ok && Array.isArray(data?.saved)) setIds(data.saved.filter((x): x is string => typeof x === "string"));
      } catch { /* the stars stay hidden */ }
    })();
    return () => { live = false; };
  }, [initial]);

  useEffect(() => {
    if (!message) return;
    const t = window.setTimeout(() => setMessage(null), 6000);
    return () => window.clearTimeout(t);
  }, [message]);

  const toggle = useCallback((id: string) => {
    const cur = idsRef.current;
    if (!cur || inFlight.current.has(id)) return;
    const wasSaved = cur.includes(id);
    const d = decideSave(cur, id, !wasSaved);
    if (!d.ok) { setMessage(d.reason === "full" ? SAVE_FULL_MESSAGE : SAVE_FAILED_MESSAGE); return; }
    setMessage(null);
    idsRef.current = d.next;
    setIds(d.next);
    inFlight.current.add(id);
    (async () => {
      let ok = false;
      let error: string | null = null;
      try {
        const res = await fetch("/api/pro/saved", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ topicId: id, saved: !wasSaved }),
        });
        ok = res.ok;
        if (!ok) error = res.status === 409 ? SAVE_FULL_MESSAGE : SAVE_FAILED_MESSAGE;
      } catch {
        error = SAVE_FAILED_MESSAGE;
      } finally {
        inFlight.current.delete(id);
      }
      if (!ok) {
        setIds((l) => {
          const next = l ? rollback(l, id, wasSaved) : l;
          idsRef.current = next;
          return next;
        });
        setMessage(error);
      }
    })();
  }, []);

  const isSaved = useCallback((id: string) => !!ids?.includes(id), [ids]);
  return { ids, isSaved, toggle, message };
}
