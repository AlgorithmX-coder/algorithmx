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
  | { type: "formSubmitted"; windowId: string; page: string; files: { name: string; path: string }[]; fields: Record<string, string>; ref: string };
