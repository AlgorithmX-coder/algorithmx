/**
 * Whose saved game is in this browser.
 *
 * Every course keeps a saved place in the browser under a key that names the
 * lesson and not the child, so on a classroom computer the next child to sign
 * in was offered the last one's place (Explorers, found 2026-11-29).
 *
 * At the moment a child signs in, whatever the previous child left is put
 * away under their own id, and whatever this child left here before is put
 * back. Nothing is thrown away, so two children can share a machine all year.
 * Settings that belong to the machine (sound, motion, voice speed) stay.
 *
 * Takes the storage as an argument so the rule is tested without a browser,
 * and never throws: a full or blocked store must not stop a sign-in.
 */
const OWNER = "ax-device-owner";
const AWAY = "ax-away:";

/** Belongs to the computer rather than to a child. */
const MACHINE = /mute|volume|comfort|motion|voice|interjection|consent|theme|:qa$/i;

type Store = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;

function keysOf(store: Store): string[] {
  const out: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k) out.push(k);
  }
  return out;
}

export function switchDeviceOwner(store: Store, next: string): void {
  try {
    const was = store.getItem(OWNER);
    if (was === next) return;

    /* Not known whose it is, the first time: put away all the same. Giving it
       to whoever signs in next is the fault this fixes. */
    const leaving = `${AWAY}${was ?? "unknown"}:`;
    for (const k of keysOf(store)) {
      if (k === OWNER || k.startsWith(AWAY) || MACHINE.test(k)) continue;
      const v = store.getItem(k);
      /* Removed first: the copy is the same size, so a full store has room
         for it only once the original has gone. If even that fails the saved
         place is lost from this machine, never shown to another child. */
      store.removeItem(k);
      if (v !== null) {
        try {
          store.setItem(leaving + k, v);
        } catch {
          /* no room */
        }
      }
    }

    const mine = `${AWAY}${next}:`;
    for (const k of keysOf(store)) {
      if (!k.startsWith(mine)) continue;
      const v = store.getItem(k);
      store.removeItem(k);
      if (v !== null) store.setItem(k.slice(mine.length), v);
    }
    store.setItem(OWNER, next);
  } catch {
    /* storage blocked or full */
  }
}
