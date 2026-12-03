"use client";

/* Keep: the state a Cyber Ops module remembers when the learner leaves.
 *
 *   const [pick, setPick] = useKeep("pick", {});      // like useState
 *   <KeepScope id={`s${si}`}>...</KeepScope>           // one scope per stage
 *   useFrameLabel(`stage ${si + 1} of 4: ${title}`);   // words for the resume screen
 *
 * Inside a <KeepProvider> (the live, saved module) every useKeep value is
 * written to a KeepStore under its scoped key ("act/s1/pick"), and read back
 * from it on mount, so carrying on restores each screen exactly as it was.
 * Outside a provider (the /dev and preview routes) useKeep is plain useState
 * and nothing is saved.
 *
 * Rules for module code:
 *  - Keep what the learner did: stage and step indexes, answers, picks, typed
 *    input, hints opened, results shown, tools unlocked. Values must be plain
 *    JSON (no Set, Map, functions or class instances).
 *  - Do NOT keep anything that moves (a timer, a running scan, an animation
 *    mid-play): it restarts from its own beginning on return.
 *  - Any component remounted with a React `key` (a new stage, a new drill)
 *    sits inside a KeepScope with that key, so each stage keeps its own values.
 *  - Two keepers of the same name in one scope share a value: give each its
 *    own key or its own KeepScope. */

import { createContext, useCallback, useContext, useEffect, useRef, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { composeLabel } from "./opsResume";

type Listener = () => void;

function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

export class KeepStore {
  private values: Record<string, unknown>;
  private labels = new Map<string, { scope: string; text: string }>();
  private listeners = new Set<Listener>();
  private seq = 0;

  constructor(initial?: Record<string, unknown>) {
    this.values = { ...(initial ?? {}) };
  }

  has(key: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.values, key);
  }

  get(key: string): unknown {
    return this.values[key];
  }

  set(key: string, value: unknown): void {
    const had = this.has(key);
    const before = this.values[key];
    this.values[key] = value;
    if (!had || !same(before, value)) this.emit();
  }

  /** A copy of every kept value, for the save. */
  snapshot(): Record<string, unknown> {
    return { ...this.values };
  }

  /** Register the words an open screen gives for where the learner is.
   *  Returns the id to drop it with when the screen closes. */
  addLabel(scope: string, text: string): string {
    const id = `l${++this.seq}`;
    this.labels.set(id, { scope, text });
    this.emit();
    return id;
  }

  dropLabel(id: string): void {
    if (this.labels.delete(id)) this.emit();
  }

  /** "Capture, stage 2 of 4: Recon": every open screen's words, outermost first. */
  label(): string {
    return composeLabel([...this.labels.values()]);
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }
}

const StoreCtx = createContext<KeepStore | null>(null);
const ScopeCtx = createContext<string>("");

export function KeepProvider({ store, children }: { store: KeepStore; children: ReactNode }) {
  return (
    <StoreCtx.Provider value={store}>
      <ScopeCtx.Provider value="">{children}</ScopeCtx.Provider>
    </StoreCtx.Provider>
  );
}

/** Nest the keys of everything inside under `id` ("act" -> "act/s1"). */
export function KeepScope({ id, children }: { id: string; children: ReactNode }) {
  const parent = useContext(ScopeCtx);
  return <ScopeCtx.Provider value={parent ? `${parent}/${id}` : id}>{children}</ScopeCtx.Provider>;
}

/** useState that the saved module remembers. The third value is true when the
 *  value came back from a save (so a mount-time shuffle or random pick can
 *  leave it alone). */
export function useKeep<T>(key: string, init: T | (() => T)): [T, Dispatch<SetStateAction<T>>, boolean] {
  const store = useContext(StoreCtx);
  const scope = useContext(ScopeCtx);
  const full = scope ? `${scope}/${key}` : key;
  const [restored] = useState(() => !!store && store.has(full));
  const [value, setValue] = useState<T>(() => {
    if (store && store.has(full)) return store.get(full) as T;
    return typeof init === "function" ? (init as () => T)() : init;
  });
  // The newest value, kept outside React so the setter can hand it to the
  // store straight away (see below) and back-to-back updates still compose.
  const latest = useRef(value);
  // A value set while the screen first mounts, or a scope change, still lands
  // in the store once React has rendered it.
  useEffect(() => {
    latest.current = value;
    store?.set(full, value);
  }, [store, full, value]);
  // The setter writes the store inside the click handler itself, not later
  // from an effect: a tab closed a few milliseconds after a click must still
  // find the click's place waiting to be saved. React is told first, so its
  // render is queued ahead of the save and the save usually carries the new
  // screen's words too.
  const set = useCallback<Dispatch<SetStateAction<T>>>(
    (next) => {
      const n = typeof next === "function" ? (next as (prev: T) => T)(latest.current) : next;
      latest.current = n;
      setValue(n);
      store?.set(full, n);
    },
    [store, full],
  );
  return [value, set, restored];
}

/** The words this screen gives for where the learner is, while it is open. */
export function useFrameLabel(text: string | null | undefined) {
  const store = useContext(StoreCtx);
  const scope = useContext(ScopeCtx);
  useEffect(() => {
    if (!store || !text) return;
    const id = store.addLabel(scope, text);
    return () => store.dropLabel(id);
  }, [store, scope, text]);
}

/** True inside a saved module (a KeepProvider). */
export function useKeepActive(): boolean {
  return useContext(StoreCtx) !== null;
}
