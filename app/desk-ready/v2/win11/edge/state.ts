/* Microsoft Edge's window state and events. Types only. */

export interface EdgeTab {
  id: string;
  /** Visited addresses, and where in them it is. */
  history: string[];
  index: number;
  /** The address bar while typing. */
  typing: string | null;
  /** The HR upload page: the file chosen, and the receipt once sent. */
  upload: { path: string | null; name: string | null; note: string; sent: { ref: string; name: string; path: string } | null; error: string | null };
  /** OneDrive or SharePoint on the web: the file ticked in the list, an open menu, and the New folder box. */
  web?: { sel: string | null; menu: string | null; naming: string | null };
  /** Hopwell Couriers: the booking form on the address it belongs to, its errors, and a Cancel being confirmed. */
  courier?: import("./courier/courierController").CourierTab;
  /** The HR site's Book time off page: the month shown, the days picked, the note. */
  leave?: { month: string; from: string | null; to: string | null; note: string; error: string | null; confirm: string | null; sent: string | null };
  /** Northfield HR sign-in: the stage, and what is typed (in memory only, never saved). */
  signin?: import("./secure/secureData").SignInTab;
  /** A lookalike sign-in page: how far it got. Nothing typed is kept. */
  fake?: import("./secure/secureData").FakeTab;
  /** Roleways and Fernley Recruitment: the forms on the address they were filled on, and the typing test. */
  jobs?: import("./jobs/jobsController").JobsTab;
}

export interface EdgeState {
  kind: "edge";
  tabs: EdgeTab[];
  active: number;
  zoom: number;
}

export type EdgeEvent =
  | { type: "pageOpened"; windowId: string; url: string; title: string; path?: string }
  | { type: "fileUploaded"; windowId: string; name: string; path: string; page: string }
  | { type: "webUploaded"; windowId: string; name: string; path: string; from: string }
  | { type: "webFolderCreated"; windowId: string; path: string }
  | { type: "webDeleted"; windowId: string; path: string }
  /** A tab dragged or moved out into a window of its own. */
  | { type: "tabMovedToWindow"; windowId: string; from: string; url: string; path?: string }
  /** A tab closed (its x, Close tab, or the last tab closing the window). */
  | { type: "tabClosed"; windowId: string; url: string }
  | { type: "formSubmitted"; windowId: string; page: string; files: { name: string; path: string }[]; fields: Record<string, string>; ref: string };
