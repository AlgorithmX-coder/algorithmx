"use client";

import Shell from "../shell/Shell";
import { MODULES } from "../modules";
import type { V2Id } from "../shell/catalogue";

/* The module definitions hold functions (checks) and figures, so they are
 * imported here on the client rather than passed from the server page. */
export default function ModuleV2({ id }: { id: V2Id }) {
  return <Shell mod={MODULES[id]} />;
}
