/* The Share box, Manage access, Version history and OneDrive's "keep on
 * this device", as one small controller every app calls: File Explorer,
 * Edge (OneDrive and SharePoint), Word, Excel, Teams and Outlook. The rules
 * live in cloud.ts; this only keeps what is open and sends the events. */

import { ME_PERSON, accessList, applyShare, linkRoleOf, linkWords, nameFor, placeOf, scopeOf, sharingOf, shortLink, suggestPeople, type LinkScope, type Role, type ShareAction } from "./cloud";
import { getNode, pathOf } from "./fs";
import type { EventInput, SimState } from "./types";
import type { ShareBoxState, ShareFrom } from "./cloudState";

type Get = () => SimState;
type SetS = (fn: (s: SimState) => SimState) => void;
type Emit = (e: EventInput) => void;

export interface CloudBase {
  get: Get;
  set: SetS;
  emit: Emit;
  now: () => number;
  closeTransient: () => void;
  /** Put text on the clipboard, as Copy does. */
  copyText: (text: string) => void;
  /** A message box saying why something cannot be done. */
  explain: (title: string, body: string) => void;
}

export type CloudController = ReturnType<typeof createCloudController>;

export function createCloudController(b: CloudBase) {
  const { get, set, emit } = b;
  const box = () => get().shareBox ?? null;
  const patchBox = (fn: (x: ShareBoxState) => ShareBoxState) => set((s) => (s.shareBox ? { ...s, shareBox: fn(s.shareBox) } : s));
  const p = (id: string) => pathOf(get().fs, id);

  /** Change sharing on the file system; a refusal shows in the box. */
  const act = (a: ShareAction): boolean => {
    const r = applyShare(get().fs, a);
    if (!r.ok) {
      if (box()) patchBox((x) => ({ ...x, error: r.error ?? null }));
      else if (r.error) b.explain("Share", r.error);
      return false;
    }
    set((s) => ({ ...s, fs: r.fs }));
    return true;
  };

  /* ----- the Share box ----- */

  function openShare(nodeId: string, from: ShareFrom) {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n) return;
    b.closeTransient();
    if (placeOf(fs, n.id) === "pc") {
      b.explain("Share", `${n.name} is only on this PC, so nobody else can open it. To share it, move it into your OneDrive or into your team's library first, then share it from there.`);
      return;
    }
    set((s) => ({ ...s, versionsBox: null, shareBox: { nodeId, from, view: "main", query: "", suggest: 0, chips: [], role: "edit", message: "", notify: true, menu: null, copied: null, sent: null, error: null } }));
    emit({ type: "shareOpened", path: p(nodeId), from });
  }
  function closeShare() {
    const x = box();
    if (!x) return;
    set((s) => ({ ...s, shareBox: null }));
    emit({ type: "shareClosed", path: p(x.nodeId) });
  }
  function setQuery(query: string) {
    patchBox((x) => ({ ...x, query, suggest: 0, error: null, copied: null, sent: null }));
  }
  function moveSuggest(d: number) {
    const x = box();
    if (!x) return;
    const n = suggestPeople(x.query, x.chips.map((c) => c.address)).length;
    if (n) patchBox((y) => ({ ...y, suggest: (y.suggest + d + n) % n }));
  }
  /** A person chosen from the suggestions: the box turns into "Add people". */
  function pickPerson(address: string) {
    const x = box();
    if (!x) return;
    const name = nameFor(address);
    if (x.chips.some((c) => c.address === address)) return;
    patchBox((y) => ({ ...y, chips: [...y.chips, { address, name }], query: "", suggest: 0, view: "add", menu: null, error: null, copied: null, sent: null }));
    emit({ type: "sharePersonPicked", path: p(x.nodeId), address, name, typed: x.query });
  }
  /** Enter in the people box: the highlighted suggestion. */
  function pickHighlighted() {
    const x = box();
    if (!x) return;
    const list = suggestPeople(x.query, x.chips.map((c) => c.address));
    const hit = list[x.suggest] ?? list[0];
    if (hit) pickPerson(hit.address);
    else if (x.query.trim()) patchBox((y) => ({ ...y, error: `We couldn't find "${x.query.trim()}". Check the name and pick them from the list.` }));
  }
  function removeChip(address: string) {
    patchBox((x) => {
      const chips = x.chips.filter((c) => c.address !== address);
      return { ...x, chips, view: chips.length ? x.view : "main" };
    });
  }
  const setRole = (role: Role) => patchBox((x) => ({ ...x, role, menu: null }));
  const setMessage = (message: string) => patchBox((x) => ({ ...x, message }));
  const setNotify = (notify: boolean) => patchBox((x) => ({ ...x, notify }));
  const setMenu = (menu: ShareBoxState["menu"]) => patchBox((x) => ({ ...x, menu: x.menu === menu ? null : menu }));
  const back = () => patchBox((x) => ({ ...x, view: "main", chips: [], query: "", menu: null, error: null }));

  /** Send: the people chosen get the role, and (if ticked) an email. */
  function send() {
    const x = box();
    if (!x) return;
    if (!x.chips.length) return patchBox((y) => ({ ...y, error: "Add a name, group, or email first." }));
    if (!act({ type: "grant", id: x.nodeId, people: x.chips, role: x.role, now: b.now() })) return;
    emit({ type: "sharedWith", path: p(x.nodeId), people: x.chips.map((c) => c.address), names: x.chips.map((c) => c.name), role: x.role, message: x.message.trim(), notify: x.notify });
    const names = x.chips.map((c) => c.name).join(" and ");
    patchBox((y) => ({ ...y, view: "main", chips: [], query: "", message: "", menu: null, sent: `Shared with ${names}.`, error: null }));
  }

  function setLinkScope(scope: LinkScope, role?: "edit" | "view") {
    const x = box();
    if (!x) return;
    patchBox((y) => ({ ...y, menu: null, copied: null }));
    if (act({ type: "setLinkScope", id: x.nodeId, scope, role })) emit({ type: "linkScopeSet", path: p(x.nodeId), scope });
  }
  /** Copy link: makes (or reuses) the link the file link settings say, and copies it. */
  function copyLink() {
    const x = box();
    if (!x) return;
    const r = applyShare(get().fs, { type: "copyLink", id: x.nodeId, now: b.now(), by: ME_PERSON.name });
    if (!r.ok || !r.link) return patchBox((y) => ({ ...y, error: r.error ?? null }));
    set((s) => ({ ...s, fs: r.fs }));
    const url = shortLink(r.fs, x.nodeId, r.link);
    b.copyText(url);
    const words = linkWords(r.link.scope, r.link.role);
    patchBox((y) => ({ ...y, copied: { url, words }, menu: null, sent: null, error: null }));
    emit({ type: "linkCopied", path: p(x.nodeId), scope: r.link.scope, role: r.link.role, url });
  }

  /* ----- Manage access ----- */

  function openAccess() {
    const x = box();
    if (!x) return;
    patchBox((y) => ({ ...y, view: "access", menu: null, copied: null, sent: null, error: null }));
    emit({ type: "manageAccessOpened", path: p(x.nodeId) });
  }
  function setGrantRole(address: string, role: Role) {
    const x = box();
    if (!x) return;
    patchBox((y) => ({ ...y, menu: null }));
    if (act({ type: "setRole", id: x.nodeId, address, role })) emit({ type: "shareRoleChanged", path: p(x.nodeId), address, role });
  }
  function removeAccess(address: string) {
    const x = box();
    if (!x) return;
    patchBox((y) => ({ ...y, menu: null }));
    if (act({ type: "removeAccess", id: x.nodeId, address })) emit({ type: "accessRemoved", path: p(x.nodeId), address, name: nameFor(address) });
  }
  function setLinkRole(linkId: string, role: "edit" | "view") {
    const x = box();
    if (!x) return;
    patchBox((y) => ({ ...y, menu: null }));
    if (act({ type: "setLinkRole", id: x.nodeId, linkId, role })) emit({ type: "linkRoleChanged", path: p(x.nodeId), linkId, role });
  }
  function deleteLink(linkId: string) {
    const x = box();
    if (!x) return;
    const l = sharingOf(getNode(get().fs, x.nodeId)).links.find((k) => k.id === linkId);
    patchBox((y) => ({ ...y, menu: null }));
    if (l && act({ type: "deleteLink", id: x.nodeId, linkId })) emit({ type: "linkDeleted", path: p(x.nodeId), scope: l.scope, role: l.role });
  }
  function stopSharing() {
    const x = box();
    if (!x) return;
    patchBox((y) => ({ ...y, menu: null }));
    if (act({ type: "stopSharing", id: x.nodeId })) emit({ type: "sharingStopped", path: p(x.nodeId) });
  }

  /* ----- Version history ----- */

  function openVersions(nodeId: string, from: ShareFrom) {
    const n = getNode(get().fs, nodeId);
    if (!n) return;
    b.closeTransient();
    if (placeOf(get().fs, n.id) === "pc") {
      b.explain("Version history", `${n.name} is only on this PC. Files in OneDrive and in your team's library keep every saved version; files only on this PC do not.`);
      return;
    }
    set((s) => ({ ...s, shareBox: null, versionsBox: { nodeId, from, viewing: null, menu: null } }));
    emit({ type: "versionsOpened", path: p(nodeId) });
  }
  const closeVersions = () => set((s) => ({ ...s, versionsBox: null }));
  const versionsMenu = (no: number | null) => set((s) => (s.versionsBox ? { ...s, versionsBox: { ...s.versionsBox, menu: s.versionsBox.menu === no ? null : no } } : s));
  function viewVersion(no: number | null) {
    const v = get().versionsBox;
    if (!v) return;
    set((s) => (s.versionsBox ? { ...s, versionsBox: { ...s.versionsBox, viewing: no, menu: null } } : s));
    if (no !== null) emit({ type: "versionViewed", path: p(v.nodeId), no });
  }
  function restoreVersion(no: number) {
    const v = get().versionsBox;
    if (!v) return;
    const r = applyShare(get().fs, { type: "restoreVersion", id: v.nodeId, no, now: b.now(), by: ME_PERSON.name });
    if (!r.ok) return b.explain("Version history", r.error ?? "That version can't be restored.");
    set((s) => ({ ...s, fs: r.fs, versionsBox: s.versionsBox ? { ...s.versionsBox, viewing: null, menu: null } : null }));
    emit({ type: "versionRestored", path: p(v.nodeId), no, by: ME_PERSON.name });
  }

  /* ----- OneDrive on this PC ----- */

  function setSync(nodeId: string, sync: "online" | "always" | "local") {
    const fs = get().fs;
    const n = getNode(fs, nodeId);
    if (!n || placeOf(fs, nodeId) === "pc") return;
    set((s) => ({ ...s, fs: { ...s.fs, nodes: { ...s.fs.nodes, [n.id]: { ...n, sync } } } }));
    emit({ type: "syncChanged", path: p(nodeId), sync });
  }

  /** What the box shows for the file link settings. */
  function linkSetting(nodeId: string) {
    const sh = sharingOf(getNode(get().fs, nodeId));
    return { scope: scopeOf(sh), role: linkRoleOf(sh) };
  }

  return {
    openShare,
    closeShare,
    setQuery,
    moveSuggest,
    pickPerson,
    pickHighlighted,
    removeChip,
    setRole,
    setMessage,
    setNotify,
    setMenu,
    back,
    send,
    setLinkScope,
    copyLink,
    openAccess,
    setGrantRole,
    removeAccess,
    setLinkRole,
    deleteLink,
    stopSharing,
    openVersions,
    closeVersions,
    versionsMenu,
    viewVersion,
    restoreVersion,
    setSync,
    linkSetting,
    accessRows: (nodeId: string) => accessList(get().fs, nodeId),
  };
}
