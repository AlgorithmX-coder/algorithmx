import type { ReactNode } from "react";
import ModuleV2 from "./v2/ModuleV2";
import { isV2 } from "./v2/shell/catalogue";

/* What /desk-ready/mN shows: the rebuilt module once its id is in
 * V2_READY (v2/shell/catalogue.ts), otherwise the first version, passed in
 * by the page. Used by all fourteen module pages, so a module moves over by
 * itself the day its id joins the list. Server-side; the page keeps its own
 * title and its own requireCourse. */
export function deskModule(id: string, firstVersion: ReactNode): ReactNode {
  return isV2(id) ? <ModuleV2 id={id} /> : firstVersion;
}
