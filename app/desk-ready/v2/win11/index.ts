/* Public interface of the Windows 11 simulator.
 *
 * Win11 is a client component. Everything else exported here is pure and
 * safe for the Do-it checks (and server code) to import. For the pure parts
 * alone, import from "./fs", "./notepadDoc", "./wm" or "./types" directly. */

export { Win11, type Win11Props } from "./Win11";
export { northfieldFs } from "./seed";
export { savedOfficeIsStale } from "./office";
export type { SimEvent, SimHandle, Win11Event, Win11Seed, SimState } from "./types";
export type { SimFs, FsNode, FsAction, FsResult, SortKey, ClashChoice } from "./fs";
export {
  ROOT,
  BIN,
  KNOWN_FOLDERS,
  applyFs,
  fsReducer,
  buildFs,
  findByPath,
  folderIdByPath,
  listFolder,
  childrenOf,
  binItems,
  pathOf,
  getNode,
  isInBin,
  searchFolder,
  sortNodes,
  typeName,
  formatSize,
  sizeOf,
  nameError,
  uniqueName,
  extOf,
  baseOf,
} from "./fs";
export { docReducer, newDoc, isDirty, caretPos, selectedText, suggestedName, type NoteDoc, type DocAction } from "./notepadDoc";
export { wmReducer, emptyWm, altTabOrder, type WmState, type WmAction, type Win, type AppKind } from "./wm";

import type { Win11Event } from "./types";

/** Events of one type from a log, typed. */
export function eventsOfType<T extends Win11Event["type"]>(log: readonly { type: string }[], type: T): Extract<Win11Event, { type: T }>[] {
  return log.filter((e) => e.type === type) as Extract<Win11Event, { type: T }>[];
}
