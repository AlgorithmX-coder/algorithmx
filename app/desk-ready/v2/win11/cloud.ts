/* OneDrive and SharePoint on the practice computer: one store behind File
 * Explorer, OneDrive and SharePoint on the web, and Teams' Shared tab.
 *
 * A file in Jordan's OneDrive or in a team library is a node of the one
 * simulated file system (fs.ts), under the top folder File Explorer shows
 * for it: "OneDrive - Northfield Supplies", or "Northfield Supplies" for the
 * synced team libraries ("Northfield Supplies/Operations Team - Documents").
 * So a file changed in any of the four windows is changed in all of them.
 *
 * Who can open a file is worked out here, purely, from where it is and the
 * sharing kept on its node: the people it was shared with by name, and its
 * links. The checks read it; nothing here touches the page. */

import { ONEDRIVE_ROOT, ORG_ROOT, findByPath, getNode, inCloud, isInBin, pathOf, topOf, type FsNode, type SimFs } from "./fs";

export { ONEDRIVE_ROOT, ORG_ROOT, inCloud };

export const ORG_NAME = "Northfield Supplies";
export const ORG_DOMAIN = "northfieldsupplies.example";
export const SITE_NAME = "Operations Team";
export const LIBRARY = "Operations Team - Documents";
export const LIB_PATH = `${ORG_ROOT}/${LIBRARY}`;
/** The addresses on the web. */
export const SP_HOST = "northfieldsupplies.sharepoint.com";
export const OD_HOST = "northfieldsupplies-my.sharepoint.com";
export const SITE_URL = `https://${SP_HOST}/sites/OperationsTeam`;
export const LIB_URL = `${SITE_URL}/Shared%20Documents`;
export const OD_URL = `https://${OD_HOST}/personal/jordan_miles_northfieldsupplies_example/Documents`;

export interface DirPerson {
  name: string;
  address: string;
  /** What the people picker shows under the name. */
  detail: string;
  /** Left Northfield (or finished a placement): still listed until removed. */
  left?: boolean;
}

const D = ORG_DOMAIN;
export const ME_PERSON: DirPerson = { name: "Jordan Miles", address: `jordan.miles@${D}`, detail: "Office Administrator" };

/** Everyone the people picker knows. Two Sarahs and two Toms on purpose:
 * picking the right one is part of sharing safely. */
export const DIRECTORY: DirPerson[] = [
  { name: "Daniel Okafor", address: `daniel.okafor@${D}`, detail: "Office Manager" },
  { name: "Sarah Patel", address: `sarah.patel@${D}`, detail: "Warehouse Supervisor" },
  { name: "Ben Turner", address: `ben.turner@${D}`, detail: "Warehouse Operative" },
  { name: "Tom Reid", address: `tom.reid@${D}`, detail: "Delivery Driver" },
  { name: "Priya Shah", address: `priya.shah@${D}`, detail: "Accounts" },
  { name: "Emma Clarke", address: `emma.clarke@${D}`, detail: "HR Advisor" },
  { name: "Sarah Pearce", address: "sarah@pearcecatering.example", detail: "Pearce Catering (External)" },
  { name: "Tom Hale", address: "tom.hale@harlowpackaging.example", detail: "Harlow Packaging (External)" },
  { name: "Kai Morgan", address: "kai.morgan@swiftstaffing.example", detail: "Swift Staffing (External)", left: true },
];

/** The Operations Team site: Daniel owns it, and its members can open and
 * change everything in its library without being sent anything. */
export const SITE_OWNERS = [`daniel.okafor@${D}`];
export const SITE_MEMBERS = [`daniel.okafor@${D}`, `sarah.patel@${D}`, `ben.turner@${D}`, ME_PERSON.address];

const low = (a: string) => a.trim().toLowerCase();
export const isInternal = (address: string) => low(address).endsWith(`@${D}`);
export const personByAddress = (address: string): DirPerson | undefined => (low(address) === low(ME_PERSON.address) ? ME_PERSON : DIRECTORY.find((p) => low(p.address) === low(address)));
export const nameFor = (address: string) => personByAddress(address)?.name ?? address;

/** The people picker: names, then addresses, starting with what was typed. */
export function suggestPeople(query: string, exclude: string[] = []): DirPerson[] {
  const q = low(query);
  if (!q) return [];
  const out = DIRECTORY.filter((p) => !exclude.some((x) => low(x) === low(p.address))).filter((p) => low(p.name).split(" ").some((w) => w.startsWith(q)) || low(p.name).startsWith(q) || low(p.address).startsWith(q));
  return out.slice(0, 6);
}

/* ---------- where a file is ---------- */

export type Place = "pc" | "onedrive" | "library";

export function placeOf(fs: SimFs, id: string): Place {
  const t = topOf(fs, id);
  if (t === ONEDRIVE_ROOT) return "onedrive";
  if (t === ORG_ROOT) return "library";
  return "pc";
}

/** "Operations Team - Documents > Stock", the way the web shows where a file is. */
export function placeLabel(fs: SimFs, id: string): string {
  const p = pathOf(fs, id).split("/");
  if (p[0] === ONEDRIVE_ROOT) return ["My files", ...p.slice(1, -1)].join(" > ");
  if (p[0] === ORG_ROOT) return p.slice(1, -1).join(" > ");
  return p.slice(0, -1).join(" > ");
}

/* ---------- sharing ---------- */

/** Can edit, Can view, or Can view but not download ("Can't download"). */
export type Role = "edit" | "view" | "nodownload";
export const ROLE_LABEL: Record<Role, string> = { edit: "Can edit", view: "Can view", nodownload: "Can't download" };

export interface Grant {
  address: string;
  name: string;
  role: Role;
  at: number;
}

/** Who a link works for: anyone at all (Northfield has turned these off),
 * anyone signed in at Northfield, or only people already added. */
export type LinkScope = "anyone" | "org" | "people";

export interface ShareLink {
  id: string;
  scope: LinkScope;
  role: "edit" | "view";
  at: number;
  by: string;
}

export interface Sharing {
  people: Grant[];
  links: ShareLink[];
  /** What Copy link makes ("File link settings"). Left out: Northfield's
   * default, People in Northfield Supplies. */
  linkScope?: LinkScope;
  /** Whether a link for the whole company lets people edit. Left out: edit. */
  linkRole?: "edit" | "view";
}

/** Northfield's default for new links, as an admin set it: anyone signed in
 * at Northfield, who can edit. It is the thing to check before copying. */
export const DEFAULT_SCOPE: LinkScope = "org";
export const scopeOf = (sh: Sharing): LinkScope => sh.linkScope ?? DEFAULT_SCOPE;
export const linkRoleOf = (sh: Sharing): "edit" | "view" => sh.linkRole ?? "edit";

export interface Version {
  no: number;
  at: number;
  by: string;
  content?: string;
  bytes?: number;
}

export const sharingOf = (n: FsNode | undefined): Sharing => ({ ...(n?.share ?? {}), people: n?.share?.people ?? [], links: n?.share?.links ?? [] });

export type Access = "owner" | Role | null;

/** What someone can do with a file, by name or by being on the team. Links
 * are counted separately (`wideLinks`), as Manage access shows them. */
export function accessFor(fs: SimFs, id: string, address: string): Access {
  const n = getNode(fs, id);
  if (!n || isInBin(fs, n.id)) return null;
  const a = low(address);
  const place = placeOf(fs, id);
  const me = a === low(ME_PERSON.address);
  if (place === "pc") return me ? "owner" : null;
  if (place === "onedrive" && me) return "owner";
  if (place === "library") {
    if (SITE_OWNERS.some((x) => low(x) === a)) return "owner";
    if (SITE_MEMBERS.some((x) => low(x) === a)) return "edit";
  }
  // Shared by name on the file, or on a folder it is in.
  let cur: FsNode | undefined = n;
  while (cur) {
    const g = cur.share?.people.find((p) => low(p.address) === a);
    if (g) return g.role;
    cur = cur.parent ? fs.nodes[cur.parent] : undefined;
  }
  return null;
}

/** Links that let in more than the people named: the whole company, or anyone. */
export const wideLinks = (fs: SimFs, id: string): ShareLink[] => sharingOf(getNode(fs, id)).links.filter((l) => l.scope !== "people");

/** The plain words for a link, as the Share box writes them. */
export function linkWords(scope: LinkScope, role: "edit" | "view"): string {
  const can = role === "edit" ? "can edit" : "can view";
  if (scope === "anyone") return `Anyone with the link ${can}`;
  if (scope === "org") return `People in ${ORG_NAME} with the link ${can}`;
  return "Only people added to the file have access";
}

/** Everyone who can open it, as Manage access lists them. */
export interface AccessRow {
  key: string;
  kind: "person" | "group" | "link";
  name: string;
  detail: string;
  role: Access;
  /** Can be changed or removed here. */
  editable: boolean;
  external?: boolean;
  left?: boolean;
  address?: string;
  linkId?: string;
}

export function accessList(fs: SimFs, id: string): AccessRow[] {
  const n = getNode(fs, id);
  if (!n) return [];
  const place = placeOf(fs, id);
  const rows: AccessRow[] = [];
  if (place === "library") {
    rows.push({ key: "owners", kind: "group", name: `${SITE_NAME} Owners`, detail: "Daniel Okafor", role: "owner", editable: false });
    rows.push({ key: "members", kind: "group", name: `${SITE_NAME} Members`, detail: "Daniel Okafor, Sarah Patel, Ben Turner, Jordan Miles", role: "edit", editable: false });
  } else {
    rows.push({ key: "me", kind: "person", name: ME_PERSON.name, detail: ME_PERSON.address, role: "owner", editable: false, address: ME_PERSON.address });
  }
  for (const g of sharingOf(n).people) {
    const p = personByAddress(g.address);
    rows.push({ key: `p:${g.address}`, kind: "person", name: g.name, detail: p?.detail ?? g.address, role: g.role, editable: true, external: !isInternal(g.address), left: p?.left, address: g.address });
  }
  for (const l of sharingOf(n).links) rows.push({ key: `l:${l.id}`, kind: "link", name: linkWords(l.scope, l.role), detail: `Made by ${l.by}`, role: l.role, editable: true, linkId: l.id });
  return rows;
}

/* ---------- changing who can see it ---------- */

export type ShareAction =
  /** Add people by name (Send in the Share box). */
  | { type: "grant"; id: string; people: { address: string; name: string }[]; role: Role; now: number }
  | { type: "setRole"; id: string; address: string; role: Role }
  | { type: "removeAccess"; id: string; address: string }
  /** File link settings: what Copy link makes. */
  | { type: "setLinkScope"; id: string; scope: LinkScope; role?: "edit" | "view" }
  /** Copy link: the link for the file link settings (an existing one is reused). */
  | { type: "copyLink"; id: string; now: number; by?: string }
  | { type: "setLinkRole"; id: string; linkId: string; role: "edit" | "view" }
  | { type: "deleteLink"; id: string; linkId: string }
  /** Stop sharing: every person added and every link, gone. */
  | { type: "stopSharing"; id: string }
  /** Version history: this version becomes the newest again. */
  | { type: "restoreVersion"; id: string; no: number; now: number; by?: string };

export interface ShareResult {
  fs: SimFs;
  ok: boolean;
  error?: string;
  link?: ShareLink;
}

const withShare = (fs: SimFs, n: FsNode, share: Sharing): SimFs => ({ ...fs, nodes: { ...fs.nodes, [n.id]: { ...n, share } } });

export function applyShare(fs: SimFs, a: ShareAction): ShareResult {
  const n = getNode(fs, a.id);
  if (!n || isInBin(fs, n.id)) return { fs, ok: false, error: "That file can't be found. It may have been moved or deleted." };
  if (a.type !== "restoreVersion" && placeOf(fs, n.id) === "pc") return { fs, ok: false, error: `${n.name} is only on this PC. Move it to OneDrive or to a team's library first, then share it from there.` };
  const sh = sharingOf(n);
  switch (a.type) {
    case "grant": {
      if (!a.people.length) return { fs, ok: false, error: "Add a name, group, or email first." };
      let people = [...sh.people];
      for (const p of a.people) {
        if (low(p.address) === low(ME_PERSON.address)) continue;
        const i = people.findIndex((x) => low(x.address) === low(p.address));
        const g: Grant = { address: p.address, name: p.name, role: a.role, at: a.now };
        if (i >= 0) people[i] = g;
        else people = [...people, g];
      }
      return { fs: withShare(fs, n, { ...sh, people }), ok: true };
    }
    case "setRole":
      return { fs: withShare(fs, n, { ...sh, people: sh.people.map((g) => (low(g.address) === low(a.address) ? { ...g, role: a.role } : g)) }), ok: true };
    case "removeAccess":
      return { fs: withShare(fs, n, { ...sh, people: sh.people.filter((g) => low(g.address) !== low(a.address)) }), ok: true };
    case "setLinkScope":
      if (a.scope === "anyone") return { fs, ok: false, error: `Your organisation doesn't allow links that work for anyone. Choose People in ${ORG_NAME} or Only people added.` };
      return { fs: withShare(fs, n, { ...sh, linkScope: a.scope, ...(a.role ? { linkRole: a.role } : {}) }), ok: true };
    case "copyLink": {
      const scope = scopeOf(sh);
      const role = linkRoleOf(sh);
      // A link for only the people added makes no new access, so it is not listed.
      if (scope === "people") return { fs, ok: true, link: { id: "people", scope, role, at: a.now, by: a.by ?? ME_PERSON.name } };
      const had = sh.links.find((l) => l.scope === scope && l.role === role);
      if (had) return { fs, ok: true, link: had };
      const link: ShareLink = { id: `lnk${sh.links.length + 1}${n.id}`, scope, role, at: a.now, by: a.by ?? ME_PERSON.name };
      return { fs: withShare(fs, n, { ...sh, links: [...sh.links, link] }), ok: true, link };
    }
    case "setLinkRole":
      return { fs: withShare(fs, n, { ...sh, links: sh.links.map((l) => (l.id === a.linkId ? { ...l, role: a.role } : l)) }), ok: true };
    case "deleteLink":
      return { fs: withShare(fs, n, { ...sh, links: sh.links.filter((l) => l.id !== a.linkId) }), ok: true };
    case "stopSharing":
      return { fs: withShare(fs, n, { people: [], links: [] }), ok: true };
    case "restoreVersion": {
      const v = n.versions?.find((x) => x.no === a.no);
      if (!v) return { fs, ok: false, error: "That version can't be found." };
      const now: Version = { no: (n.versions?.length ?? 0) + 1, at: n.modified, by: n.by ?? ME_PERSON.name, ...(n.content !== undefined ? { content: n.content } : {}), ...(typeof n.bytes === "number" ? { bytes: n.bytes } : {}) };
      const node: FsNode = { ...n, versions: [...(n.versions ?? []), now], modified: a.now, by: a.by ?? ME_PERSON.name, syncAt: a.now };
      delete node.content;
      delete node.bytes;
      if (v.content !== undefined) node.content = v.content;
      if (typeof v.bytes === "number") node.bytes = v.bytes;
      return { fs: { ...fs, nodes: { ...fs.nodes, [n.id]: node } }, ok: true };
    }
  }
}

/** The version number the file itself is (newest). */
export const currentVersion = (n: FsNode) => (n.versions?.length ?? 0) + 1;

/* ---------- links on the web ---------- */

/** The address a file opens at on the web (what a link or "View online" opens). */
export function webUrlFor(fs: SimFs, id: string): string | null {
  const p = pathOf(fs, id).split("/");
  const enc = (xs: string[]) => xs.map(encodeURIComponent).join("/");
  if (p[0] === ONEDRIVE_ROOT) return `${OD_URL}/${enc(p.slice(1))}`;
  if (p[0] === ORG_ROOT && p[1] === LIBRARY) return `${LIB_URL}/${enc(p.slice(2))}`;
  return null;
}

/** The file system path behind a OneDrive or SharePoint address, or null. */
export function pathForUrl(url: string): string | null {
  const clean = url.split("?")[0].split("#")[0].replace(/\/+$/, "");
  const dec = (s: string) => s.split("/").filter(Boolean).map((x) => decodeURIComponent(x)).join("/");
  if (clean === OD_URL || clean.startsWith(`${OD_URL}/`)) return [ONEDRIVE_ROOT, dec(clean.slice(OD_URL.length))].filter(Boolean).join("/");
  if (clean === LIB_URL || clean.startsWith(`${LIB_URL}/`)) return [LIB_PATH, dec(clean.slice(LIB_URL.length))].filter(Boolean).join("/");
  if (clean === SITE_URL) return LIB_PATH;
  return null;
}

/** A short sharing link, the kind Copy link puts on the clipboard. */
export function shortLink(fs: SimFs, id: string, link: { id: string; role: "edit" | "view" }): string {
  const host = placeOf(fs, id) === "onedrive" ? OD_HOST : SP_HOST;
  const kind = getNode(fs, id)?.name.toLowerCase().endsWith(".xlsx") ? "x" : getNode(fs, id)?.name.toLowerCase().endsWith(".docx") ? "w" : "b";
  let h = 0;
  for (const c of `${id}:${link.id}:${link.role}`) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return `https://${host}/:${kind}:/${placeOf(fs, id) === "onedrive" ? "g/personal/jordan_miles" : "s/OperationsTeam"}/E${h.toString(36).toUpperCase().padStart(7, "Q")}${link.role === "edit" ? "e" : "v"}`;
}

/** A node by path, for the checks. */
export const nodeAt = (fs: SimFs, path: string) => findByPath(fs, path);
