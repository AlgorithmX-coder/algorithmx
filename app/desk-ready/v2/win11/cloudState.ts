/* The Share box, Manage access and Version history: what is open, and the
 * events they send. Types only. The model they change is cloud.ts. */

import type { LinkScope, Role } from "./cloud";

export type ShareFrom = "explorer" | "edge" | "word" | "excel" | "teams" | "outlook";

export interface ShareBoxState {
  nodeId: string;
  from: ShareFrom;
  /** The main box, "Add people" once a name is chosen, or Manage access. */
  view: "main" | "add" | "access";
  query: string;
  /** The highlighted suggestion under the people box. */
  suggest: number;
  chips: { address: string; name: string }[];
  role: Role;
  message: string;
  notify: boolean;
  /** A drop-down that is open: the link scope, the add role, a person's role, a link's role. */
  menu: null | "scope" | "linkRole" | "addRole" | `grant:${string}` | `link:${string}`;
  /** "Link copied" after Copy link. */
  copied: { url: string; words: string } | null;
  /** "Shared with Emma Clarke" after Send. */
  sent: string | null;
  error: string | null;
}

export interface VersionsBoxState {
  nodeId: string;
  from: ShareFrom;
  /** The version open read-only (View). */
  viewing: number | null;
  menu: number | null;
}

export type CloudEvent =
  | { type: "shareOpened"; path: string; from: ShareFrom }
  | { type: "shareClosed"; path: string }
  | { type: "sharePersonPicked"; path: string; address: string; name: string; typed: string }
  | { type: "sharedWith"; path: string; people: string[]; names: string[]; role: Role; message: string; notify: boolean }
  | { type: "shareRoleChanged"; path: string; address: string; role: Role }
  | { type: "accessRemoved"; path: string; address: string; name: string }
  | { type: "linkScopeSet"; path: string; scope: LinkScope }
  | { type: "linkCopied"; path: string; scope: LinkScope; role: "edit" | "view"; url: string }
  | { type: "linkRoleChanged"; path: string; linkId: string; role: "edit" | "view" }
  | { type: "linkDeleted"; path: string; scope: LinkScope; role: "edit" | "view" }
  | { type: "sharingStopped"; path: string }
  | { type: "manageAccessOpened"; path: string }
  | { type: "versionsOpened"; path: string }
  | { type: "versionViewed"; path: string; no: number }
  | { type: "versionRestored"; path: string; no: number; by: string }
  | { type: "syncChanged"; path: string; sync: "online" | "local" | "always" };
