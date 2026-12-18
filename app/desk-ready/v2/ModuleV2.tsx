"use client";

import Shell from "./shell/Shell";
import { MODULES } from "./modules";
import { V2_READY, type V2Id } from "./shell/catalogue";
import type { ModuleDefV2 } from "./shell/types";

/* The modules before each one, in course order: modules open in order, so
 * the shell checks the one before is finished before opening this one.
 * Built once here, so the shell is always handed the same list. */
const EARLIER = Object.fromEntries(V2_READY.map((id, i) => [id, V2_READY.slice(0, i).map((x) => MODULES[x])])) as Record<V2Id, ModuleDefV2[]>;

/* The module definitions hold functions (checks) and figures, so they are
 * imported here on the client rather than passed from the server page. */
export default function ModuleV2({ id }: { id: V2Id }) {
  return <Shell mod={MODULES[id]} earlier={EARLIER[id]} />;
}
